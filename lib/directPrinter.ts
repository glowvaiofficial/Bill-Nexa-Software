import { Order } from '@/types';
import { generateReceiptESCPOS, generateKOTESCPOS, generateTestPrintESCPOS, ReceiptDetails, EscposStyle } from './escpos';

export type DirectPrinterType = 'bluetooth' | 'usb' | 'none';

export interface DirectPrinterState {
  connected: boolean;
  type: DirectPrinterType;
  name: string;
}

// Global active hardware connection references
let bluetoothDevice: any = null;
let bluetoothCharacteristic: any = null;

let usbDevice: any = null;
let usbEndpointOut: number | null = null;

let currentPrinterState: DirectPrinterState = {
  connected: false,
  type: 'none',
  name: 'No Hardware Printer',
};

// Listeners for UI connection status updates
type StatusListener = (state: DirectPrinterState) => void;
const statusListeners: Set<StatusListener> = new Set();

export function subscribePrinterStatus(listener: StatusListener): () => void {
  statusListeners.add(listener);
  listener(currentPrinterState);
  return () => {
    statusListeners.delete(listener);
  };
}

function notifyStatusChange() {
  statusListeners.forEach((l) => l(currentPrinterState));
}

function markPrinterDisconnected() {
  bluetoothDevice = null;
  bluetoothCharacteristic = null;
  usbDevice = null;
  usbEndpointOut = null;
  currentPrinterState = {
    connected: false,
    type: 'none',
    name: 'No Hardware Printer',
  };
  notifyStatusChange();
}

// Check Web Bluetooth API availability
export function isWebBluetoothSupported(): boolean {
  return typeof window !== 'undefined' && 'bluetooth' in navigator;
}

// Check WebUSB API availability
export function isWebUSBSupported(): boolean {
  return typeof window !== 'undefined' && 'usb' in navigator;
}

// 1. CONNECT VIA WEB BLUETOOTH
export async function connectWebBluetooth(): Promise<DirectPrinterState> {
  if (!isWebBluetoothSupported()) {
    throw new Error('Web Bluetooth is not supported in this browser. Please use Google Chrome or Microsoft Edge.');
  }

  let device: any = null;
  try {
    // Common BLE printer and UART services. Classic Bluetooth SPP is not
    // exposed by the browser Bluetooth API.
    const optionalServices = [
      '000018f0-0000-1000-8000-00805f9b34fb', // Common ESC/POS
      '0000ff00-0000-1000-8000-00805f9b34fb', // Custom ESC/POS
      '0000ffe0-0000-1000-8000-00805f9b34fb', // Common BLE UART
      '0000fff0-0000-1000-8000-00805f9b34fb', // Common BLE UART
      '0000e025-0000-1000-8000-00805f9b34fb', // Retsol / Everyday
      '49535343-fe7d-4ae5-8fa9-9fafd205e455', // ISSC Transparent Serial
    ];

    device = await (navigator as any).bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: optionalServices,
    });

    if (!device) {
      throw new Error('No Bluetooth thermal printer selected.');
    }

    bluetoothDevice = device;

    // Handle unexpected disconnection
    device.addEventListener('gattserverdisconnected', () => {
      if (bluetoothDevice === device) markPrinterDisconnected();
    });

    const server = await device.gatt.connect();

    // Discover write characteristic across services
    const services = await server.getPrimaryServices();
    let writeChar: any = null;

    for (const service of services) {
      const characteristics = await service.getCharacteristics();
      for (const char of characteristics) {
        if (char.properties.write || char.properties.writeWithoutResponse) {
          writeChar = char;
          break;
        }
      }
      if (writeChar) break;
    }

    if (!writeChar) {
      throw new Error('No writable BLE printer service was found. Classic Bluetooth SPP printers are not supported by browser direct printing.');
    }

    bluetoothCharacteristic = writeChar;
    currentPrinterState = {
      connected: true,
      type: 'bluetooth',
      name: device.name || 'Bluetooth Thermal Printer',
    };

    notifyStatusChange();
    return currentPrinterState;
  } catch (err: any) {
    if (device && bluetoothDevice === device) {
      try {
        if (device.gatt?.connected) device.gatt.disconnect();
      } catch {}
      markPrinterDisconnected();
    }
    console.error('Web Bluetooth Connection Error:', err);
    throw new Error(err.message || 'Failed to connect via Web Bluetooth.');
  }
}

// 2. CONNECT VIA WEB USB
export async function connectWebUSB(): Promise<DirectPrinterState> {
  if (!isWebUSBSupported()) {
    throw new Error('WebUSB is not supported in this browser. Please use Google Chrome or Microsoft Edge.');
  }

  let device: any = null;
  try {
    // Empty filter intentionally shows every USB device in the OS picker, not just known
    // printer vendor/product IDs — there's no single registry of thermal-printer IDs to
    // filter against, so this trades a stricter picker for not silently excluding a real
    // printer. The tradeoff: a non-printer USB device can be selected by mistake.
    device = await (navigator as any).usb.requestDevice({
      filters: [],
    });

    if (!device) {
      throw new Error('No USB thermal printer selected.');
    }

    device.addEventListener('disconnect', () => {
      if (usbDevice === device) markPrinterDisconnected();
    });

    await device.open();

    if (device.configuration === null) {
      await device.selectConfiguration(1);
    }

    // Find interface with bulk OUT endpoint for thermal printer
    let targetInterface: any = null;
    let targetEndpoint: number | null = null;

    for (const iface of device.configuration.interfaces) {
      for (const alt of iface.alternates) {
        for (const ep of alt.endpoints) {
          if (ep.direction === 'out' && ep.type === 'bulk') {
            targetInterface = iface;
            targetEndpoint = ep.endpointNumber;
            break;
          }
        }
        if (targetEndpoint !== null) break;
      }
      if (targetEndpoint !== null) break;
    }

    if (targetInterface === null || targetEndpoint === null) {
      throw new Error('Could not find USB bulk OUT endpoint on selected thermal printer.');
    }

    await device.claimInterface(targetInterface.interfaceNumber);

    usbDevice = device;
    usbEndpointOut = targetEndpoint;

    currentPrinterState = {
      connected: true,
      type: 'usb',
      name: device.productName || device.manufacturerName || 'USB Thermal Printer',
    };

    notifyStatusChange();
    return currentPrinterState;
  } catch (err: any) {
    if (device) {
      if (usbDevice === device) markPrinterDisconnected();
      try {
        if (device.opened) await device.close();
      } catch {}
    }
    console.error('WebUSB Connection Error:', err);
    throw new Error(err.message || 'Failed to connect via WebUSB.');
  }
}

// SILENT AUTO-RECONNECT FOR PREVIOUSLY PAIRED USB PRINTERS
export async function tryAutoReconnectUSB(): Promise<boolean> {
  if (!isWebUSBSupported() || currentPrinterState.connected) return false;

  try {
    const devices = await (navigator as any).usb.getDevices();
    if (!devices || devices.length === 0) return false;

    const device = devices[0];
    await device.open();

    if (device.configuration === null) {
      await device.selectConfiguration(1);
    }

    let targetInterface: any = null;
    let targetEndpoint: number | null = null;

    for (const iface of device.configuration.interfaces) {
      for (const alt of iface.alternates) {
        for (const ep of alt.endpoints) {
          if (ep.direction === 'out' && ep.type === 'bulk') {
            targetInterface = iface;
            targetEndpoint = ep.endpointNumber;
            break;
          }
        }
        if (targetEndpoint !== null) break;
      }
      if (targetEndpoint !== null) break;
    }

    if (targetInterface !== null && targetEndpoint !== null) {
      await device.claimInterface(targetInterface.interfaceNumber);
      usbDevice = device;
      usbEndpointOut = targetEndpoint;
      currentPrinterState = {
        connected: true,
        type: 'usb',
        name: device.productName || device.manufacturerName || 'USB Thermal Printer',
      };
      notifyStatusChange();
      return true;
    }
  } catch (e) {
    console.warn("Silent USB auto-connect notice:", e);
  }
  return false;
}

// 3. DISCONNECT HARDWARE PRINTER
export async function disconnectDirectPrinter(): Promise<void> {
  try {
    if (bluetoothDevice && bluetoothDevice.gatt && bluetoothDevice.gatt.connected) {
      bluetoothDevice.gatt.disconnect();
    }
  } catch {}

  try {
    if (usbDevice && usbDevice.opened) {
      await usbDevice.close();
    }
  } catch {}

  markPrinterDisconnected();
}

// 4. SEND ESC/POS BYTES DIRECTLY TO PRINTER
export async function sendBytesDirect(data: Uint8Array): Promise<void> {
  if (!currentPrinterState.connected) {
    throw new Error('No direct hardware printer connected.');
  }

  try {
    if (currentPrinterState.type === 'bluetooth' && bluetoothCharacteristic) {
      const BLE_CHUNK_SIZE = 20;
      for (let offset = 0; offset < data.length; offset += BLE_CHUNK_SIZE) {
        const chunk = data.slice(offset, offset + BLE_CHUNK_SIZE);
        if (bluetoothCharacteristic.properties.writeWithoutResponse) {
          await bluetoothCharacteristic.writeValueWithoutResponse(chunk);
        } else {
          await bluetoothCharacteristic.writeValue(chunk);
        }
        // Brief delay to prevent hardware buffer overrun
        await new Promise((resolve) => setTimeout(resolve, 30));
      }
      return;
    }

    if (currentPrinterState.type === 'usb' && usbDevice && usbEndpointOut !== null) {
      const USB_CHUNK_SIZE = 512;
      for (let offset = 0; offset < data.length; offset += USB_CHUNK_SIZE) {
        const chunk = data.slice(offset, offset + USB_CHUNK_SIZE);
        const result = await usbDevice.transferOut(usbEndpointOut, chunk);
        if (result.status !== 'ok' || result.bytesWritten !== chunk.byteLength) {
          throw new Error(`USB printer accepted ${result.bytesWritten} of ${chunk.byteLength} bytes (${result.status}).`);
        }
        await new Promise((resolve) => setTimeout(resolve, 20));
      }
      return;
    }
  } catch (error) {
    markPrinterDisconnected();
    throw error;
  }

  throw new Error('Printer disconnected or unavailable.');
}

// 5. HIGH-LEVEL DIRECT PRINTING FUNCTIONS

// After each bill is cut, the printer waits this long so the cashier can tear the bill off before the next copy or the
// KOT prints. The bill's own data ends with a cut, so the pause is what gives the tearing time.
export const TEAR_PAUSE_MS = 4000;
export async function printDirectOrder(
  order: Order,
  mode: 'bill-only' | 'kot-only' | 'bill-kot' = 'bill-only',
  paperWidth: string = '80mm',
  details: ReceiptDetails = { name: 'MY RESTAURANT' },
  copies: number = 1,
  style: EscposStyle = { font: 'clean-sans', size: 'large' }
): Promise<void> {
  const numCopies = Math.max(1, copies);
  let copiesPrinted = 0;

  if (mode === 'bill-only' || mode === 'bill-kot') {
    for (let c = 0; c < numCopies; c++) {
      if (c > 0) {
        await new Promise((resolve) => setTimeout(resolve, TEAR_PAUSE_MS));
      }
      const billBytes = generateReceiptESCPOS(order, paperWidth, details, style);
      try {
        await sendBytesDirect(billBytes);
        copiesPrinted++;
      } catch (err: any) {
        // Report exactly how far we got so the caller can tell "nothing printed" from
        // "the printer went offline halfway through a 3-copy bill" instead of one generic error.
        throw new Error(
          `Bill copy ${c + 1} of ${numCopies} failed (${copiesPrinted} copy${copiesPrinted === 1 ? '' : 'ies'} printed before this): ${err?.message || err}`
        );
      }
    }
  }

  if (mode === 'kot-only' || mode === 'bill-kot') {
    if (mode === 'bill-kot') {
      // Stop after the bill is cut, so the bill can be torn off, then print the KOT.
      await new Promise((resolve) => setTimeout(resolve, TEAR_PAUSE_MS));
    }
    const kotBytes = generateKOTESCPOS(order, paperWidth, details.name, style);
    try {
      await sendBytesDirect(kotBytes);
    } catch (err: any) {
      const billNote = mode === 'bill-kot' ? ` (bill already printed ${copiesPrinted} copy${copiesPrinted === 1 ? '' : 'ies'})` : '';
      throw new Error(`KOT print failed${billNote}: ${err?.message || err}`);
    }
  }
}

export async function printDirectTest(paperWidth: string = '80mm'): Promise<void> {
  const testBytes = generateTestPrintESCPOS(paperWidth);
  await sendBytesDirect(testBytes);
}

export function getDirectPrinterState(): DirectPrinterState {
  return currentPrinterState;
}
