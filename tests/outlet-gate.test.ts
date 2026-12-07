import { describe, it, expect } from 'vitest';
import { missingSetupFields } from '@/lib/outletSetup';

// The profile saved by /api/outlet/setup, exactly as it is stored (paper width under default_paper_width).
const saved = {
  owner_name: 'Super Man',
  email: 'owner@example.com',
  phone: '8074679994',
  restaurant_name: 'Test Restaurant',
  business_type: 'Restaurant',
  address: 'Test Road, Chennai 600001',
  state: 'Tamil Nadu',
  fssai_no: '12345678901234',
  order_types: ['dine_in'],
  table_count: 2,
  upi_id: 'shop@okaxis',
  default_paper_width: '80mm',
};

describe('outlet gate reads the saved profile', () => {
  it('a complete saved outlet is not sent back to setup', () => {
    expect(missingSetupFields(saved)).toEqual([]);
  });

  it('a missing paper width is still reported', () => {
    const { default_paper_width: _gone, ...noWidth } = saved;
    expect(missingSetupFields(noWidth)).toEqual(['paper_width']);
  });

  it('an unknown paper width is still reported', () => {
    expect(missingSetupFields({ ...saved, default_paper_width: '90mm' })).toEqual(['paper_width']);
  });
});
