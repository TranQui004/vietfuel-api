'use strict';

import { copyText, initShell } from './core.js';

const VCB_BANK = 'VCB';
const VCB_ACCOUNT = '1031469938';
const VCB_MEMO = 'Ung ho VietFuel API';
const PAYPAL_URL = 'https://paypal.me/TranQui004';

function buildVietQrUrl(amount) {
  const params = new URLSearchParams();
  if (amount) params.set('amount', String(amount));
  params.set('addInfo', VCB_MEMO);
  return `https://img.vietqr.io/image/${VCB_BANK}-${VCB_ACCOUNT}-compact2.png?${params.toString()}`;
}

document.addEventListener('DOMContentLoaded', () => {
  initShell('support');

  const qrImg = document.getElementById('vietqr-img');
  const presetBtns = document.querySelectorAll('#qr-amount-presets .date-preset-btn');

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const amount = btn.getAttribute('data-amount') || '';
      presetBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      if (qrImg) {
        qrImg.src = buildVietQrUrl(amount);
      }
    });
  });

  document.getElementById('copy-vcb-account')?.addEventListener('click', () => {
    copyText(VCB_ACCOUNT);
  });

  document.getElementById('copy-vcb-memo')?.addEventListener('click', () => {
    copyText(VCB_MEMO);
  });

  document.getElementById('copy-paypal')?.addEventListener('click', () => {
    copyText(PAYPAL_URL);
  });
});
