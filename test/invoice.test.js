var test = require('node:test');
var assert = require('node:assert').strict;
var invoice = require('../lib/invoice');
var pricing = require('../lib/pricing');

function compareFigures(order, expectedInvoice, expectedCheckout) {
  var invoiceFigures = invoice.computeInvoiceFigures(order);
  var checkout = pricing.computeTotals(order.items, order.coupon);
  var rows = invoiceFigures.rows;

  assert.deepStrictEqual({
    subtotal: invoiceFigures.subtotal,
    discount: invoiceFigures.discount,
    tax: invoiceFigures.tax,
    cgst: invoiceFigures.cgst,
    sgst: invoiceFigures.sgst,
    total: invoiceFigures.total,
    rates: rows.map(function (row) { return row.gstPercent; }),
    lineTaxes: rows.map(function (row) { return row.lineTax; })
  }, expectedInvoice);

  assert.deepStrictEqual({
    discount: checkout.discount,
    tax: checkout.tax,
    cgst: checkout.cgst,
    sgst: checkout.sgst,
    total: checkout.total,
    rates: checkout.lines.map(function (line) { return line.gstPercent; }),
    lineTaxes: checkout.lines.map(function (line) { return line.tax; })
  }, expectedCheckout);
}

test('CURRENT BEHAVIOUR: #1001 invoice uses the 5% and 12% HSN slabs', function () {
  // Saved checkout lines have an HSN code but no explicit GST rate.
  compareFigures({
    id: 1001,
    coupon: '',
    items: [
      { id: 1, name: 'Rice', price: 640, qty: 2, hsn: '1006', gstRate: undefined },
      { id: 2, name: 'Ghee', price: 400, qty: 2, hsn: '0405', gstRate: undefined }
    ]
  }, {
    subtotal: 2080, discount: 0, tax: 160, cgst: 80, sgst: 80, total: 2240,
    rates: [5, 12], lineTaxes: [64, 96]
  }, {
    discount: 0, tax: 160, cgst: 80, sgst: 80, total: 2240,
    rates: [5, 12], lineTaxes: [64, 96]
  });
});

test('CURRENT BEHAVIOUR: #1002 invoice applies SAVE10 before GST', function () {
  // An explicit rate isolates the coupon calculation from the HSN fallback.
  compareFigures({
    id: 1002,
    coupon: 'SAVE10',
    items: [
      { id: 3, name: 'Pulses', price: 300, qty: 2, hsn: '0713', gstRate: 5 }
    ]
  }, {
    subtotal: 600, discount: 60, tax: 27, cgst: 13.5, sgst: 13.5, total: 567,
    rates: [5], lineTaxes: [27]
  }, {
    discount: 60, tax: 27, cgst: 13.5, sgst: 13.5, total: 567,
    rates: [5], lineTaxes: [27]
  });
});

test('CURRENT BEHAVIOUR: #1004 invoice applies the SAVE10 cap on 2240', function () {
  compareFigures({
    id: 1004,
    coupon: 'SAVE10',
    items: [
      { id: 4, name: 'Rice', price: 560, qty: 4, hsn: '1006', gstRate: 5 }
    ]
  }, {
    subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5,
    rates: [5], lineTaxes: [104.5]
  }, {
    discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5,
    rates: [5], lineTaxes: [104.5]
  });
});

test('CURRENT BEHAVIOUR: #1008 invoice matches checkout for 18% items without a coupon', function () {
  compareFigures({
    id: 1008,
    coupon: '',
    items: [
      { id: 5, name: 'Tea', price: 150, qty: 2, hsn: '0902', gstRate: 18 },
      { id: 6, name: 'Coffee', price: 250, qty: 2, hsn: '0901', gstRate: undefined }
    ]
  }, {
    subtotal: 800, discount: 0, tax: 144, cgst: 72, sgst: 72, total: 944,
    rates: [18, 18], lineTaxes: [54, 90]
  }, {
    discount: 0, tax: 144, cgst: 72, sgst: 72, total: 944,
    rates: [18, 18], lineTaxes: [54, 90]
  });
});

test('invoice matches checkout for mixed HSN slabs and capped SAVE10', function () {
  var order = {
    id: 2001,
    coupon: 'SAVE10',
    items: [
      { id: 1, name: 'Rice', price: 640, qty: 2, hsn: '1006' },
      { id: 2, name: 'Ghee', price: 480, qty: 2, hsn: '0405' }
    ],
    subtotal: 2240,
    discount: 150,
    tax: 167.2,
    total: 2257.2
  };

  compareFigures(order, {
    subtotal: 2240, discount: 150, tax: 167.2, cgst: 83.6, sgst: 83.6, total: 2257.2,
    rates: [5, 12], lineTaxes: [59.71, 107.49]
  }, {
    discount: 150, tax: 167.2, cgst: 83.6, sgst: 83.6, total: 2257.2,
    rates: [5, 12], lineTaxes: [59.71, 107.49]
  });
  var html = invoice.render(order);
  assert.match(html, /Invoice Total<\/td><td class="r">.2257\.20<\/td>/);
  assert.doesNotMatch(html, /Accountant Reconciliation Notice/);

  // The same HSN items could have been billed under the earlier flat rate.
  var legacyOrder = Object.assign({}, order, {
    coupon: '',
    discount: 0,
    tax: 403.2,
    total: 2643.2
  });
  var legacyFigures = invoice.computeInvoiceFigures(legacyOrder);
  assert.deepStrictEqual(legacyFigures.rows.map(function (row) {
    return [row.gstPercent, row.lineTax];
  }), [[18, 230.4], [18, 172.8]]);
  assert.strictEqual(legacyFigures.tax, 403.2);
  assert.strictEqual(legacyFigures.total, 2643.2);
  assert.doesNotMatch(invoice.render(legacyOrder), /Accountant Reconciliation Notice/);
});
