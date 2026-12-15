'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { cloudOn, deskwrenBase } = require('../src/cloudurl.js');

test('cloudOn: chỉ bật khi có địa chỉ và chưa tắt', () => {
  assert.strictEqual(cloudOn({}), false);
  assert.strictEqual(cloudOn({ DESKWREN_CLOUD_URL: '' }), false);
  assert.strictEqual(cloudOn({ DESKWREN_CLOUD_URL: '   ' }), false);
  assert.strictEqual(cloudOn({ DESKWREN_CLOUD_URL: 'https://cloud.example.com' }), true);
  assert.strictEqual(cloudOn({ DESKWREN_CLOUD_URL: 'https://cloud.example.com', DESKWREN_NO_CLOUD: '1' }), false);
  assert.strictEqual(cloudOn({ DESKWREN_CLOUD_URL: 'https://cloud.example.com', DESKWREN_NO_CLOUD: 'true' }), false);
  assert.strictEqual(cloudOn({ DESKWREN_CLOUD_URL: 'https://cloud.example.com', DESKWREN_NO_CLOUD: '0' }), true);
});

test('deskwrenBase: chuẩn hoá địa chỉ', () => {
  assert.strictEqual(deskwrenBase('Cloud.Example.com/path/'), 'https://cloud.example.com');
  assert.strictEqual(deskwrenBase(''), '');
});
