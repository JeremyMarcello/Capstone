update public.products
set
  stock_qty = 0,
  stock_status = public.compute_product_stock_status(0)
where source = 'seed'
  and stock_qty is null
  and product_code in (
    'HM-C1-001',
    'HM-C1-002',
    'HM-C1-003',
    'HM-C1-004',
    'HM-C1-005',
    'HM-C1-006',
    'HM-C1-007',
    'HM-C2-001',
    'HM-C2-002',
    'HM-C2-003',
    'HM-C2-004',
    'HM-C2-005'
  );
