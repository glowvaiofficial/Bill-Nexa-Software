import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

function mockUsbDevice(withOutputEndpoint = true) {
  let disconnectListener: (() => void) | undefined;
  const device = {
    opened: false,
    configuration: {
      interfaces: withOutputEndpoint
        ? [{ interfaceNumber: 2, alternates: [{ endpoints: [{ direction: 'out', type: 'bulk', endpointNumber: 4 }] }] }]
        : [{ interfaceNumber: 2, alternates: [{ endpoints: [] }] }],
    },
    productName: 'Test Thermal Printer',
    manufacturerName: 'Test',
    addEventListener: vi.fn((eventName: string, listener: () => void) => {
      if (eventName === 'disconnect') disconnectListener = listener;
    }),
    open: vi.fn(async () => { device.opened = true; }),
    selectConfiguration: vi.fn(async () => undefined),
    claimInterface: vi.fn(async () => undefined),
    close: vi.fn(async () => { device.opened = false; }),
    transferOut: vi.fn(async (_endpoint: number, data: Uint8Array) => ({ status: 'ok', bytesWritten: data.byteLength })),
  };

  return {
    device,
    disconnect: () => disconnectListener?.(),
  };
}

function stubUsb(device: ReturnType<typeof mockUsbDevice>['device']) {
  vi.stubGlobal('window', {});
  vi.stubGlobal('navigator', {
    usb: {
      requestDevice: vi.fn().mockResolvedValue(device),
      getDevices: vi.fn().mockResolvedValue([]),
    },
  });
}

function mockBluetoothDevice() {
  let disconnectListener: (() => void) | undefined;
  const writeCharacteristic = {
    properties: { write: true, writeWithoutResponse: false },
    writeValue: vi.fn(async (_value: Uint8Array) => undefined),
  };
  const service = { getCharacteristics: vi.fn(async () => [writeCharacteristic]) };
  const server = { getPrimaryServices: vi.fn(async () => [service]) };
  const gatt = {
    connected: false,
    connect: vi.fn(async () => {
      gatt.connected = true;
      return server;
    }),
    disconnect: vi.fn(() => {
      gatt.connected = false;
      disconnectListener?.();
    }),
  };
  const device = {
    name: 'Test BLE Printer',
    gatt,
    addEventListener: vi.fn((eventName: string, listener: () => void) => {
      if (eventName === 'gattserverdisconnected') disconnectListener = listener;
    }),
  };

  return { device, writeCharacteristic, disconnect: () => disconnectListener?.() };
}

function stubBluetooth(device: ReturnType<typeof mockBluetoothDevice>['device']) {
  vi.stubGlobal('window', {});
  vi.stubGlobal('navigator', {
    bluetooth: { requestDevice: vi.fn().mockResolvedValue(device) },
  });
}

beforeEach(() => vi.resetModules());
afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('direct printer connection state', () => {
  it('connects to BLE printers using common UART services and clears status on disconnect', async () => {
    const { device, disconnect } = mockBluetoothDevice();
    stubBluetooth(device);
    const printer = await import('@/lib/directPrinter');

    const state = await printer.connectWebBluetooth();
    expect(state).toMatchObject({ connected: true, type: 'bluetooth', name: 'Test BLE Printer' });
    const requestOptions = (navigator as any).bluetooth.requestDevice.mock.calls[0][0];
    expect(requestOptions.optionalServices).toContain('0000ffe0-0000-1000-8000-00805f9b34fb');
    expect(requestOptions.optionalServices).not.toContain('00001101-0000-1000-8000-00805f9b34fb');

    disconnect();

    expect(printer.getDirectPrinterState().connected).toBe(false);
  });

  it('sends Bluetooth data in 20-byte BLE-compatible chunks', async () => {
    const { device, writeCharacteristic } = mockBluetoothDevice();
    stubBluetooth(device);
    const printer = await import('@/lib/directPrinter');
    await printer.connectWebBluetooth();

    await printer.sendBytesDirect(new Uint8Array(21));

    expect(writeCharacteristic.writeValue.mock.calls.map(([chunk]) => chunk.byteLength)).toEqual([20, 1]);
  });

  it('clears USB connection status when the device is unplugged', async () => {
    const { device, disconnect } = mockUsbDevice();
    stubUsb(device);
    const printer = await import('@/lib/directPrinter');

    await printer.connectWebUSB();
    expect(printer.getDirectPrinterState().connected).toBe(true);

    disconnect();

    expect(printer.getDirectPrinterState()).toEqual({
      connected: false,
      type: 'none',
      name: 'No Hardware Printer',
    });
  });

  it('marks a printer disconnected when WebUSB stalls or only writes part of a chunk', async () => {
    const { device } = mockUsbDevice();
    stubUsb(device);
    const printer = await import('@/lib/directPrinter');
    await printer.connectWebUSB();
    device.transferOut.mockResolvedValue({ status: 'stall', bytesWritten: 1 });

    await expect(printer.sendBytesDirect(new Uint8Array([1, 2]))).rejects.toThrow('accepted 1 of 2 bytes (stall)');
    expect(printer.getDirectPrinterState().connected).toBe(false);
  });

  it('closes a USB device when pairing fails before finding a writable endpoint', async () => {
    const { device } = mockUsbDevice(false);
    stubUsb(device);
    const printer = await import('@/lib/directPrinter');

    await expect(printer.connectWebUSB()).rejects.toThrow('Could not find USB bulk OUT endpoint');

    expect(device.close).toHaveBeenCalledOnce();
    expect(printer.getDirectPrinterState().connected).toBe(false);
  });
});
