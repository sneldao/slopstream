// Wallet SDK 2.x fixed the dust-wallet reconnect defect that required the
// Wave 2 readPackage pin. Keep this hook as a no-op so older checkout scripts
// that expect the file do not fail; dependency versions now come solely from
// package.json/pnpm-lock.yaml.
function readPackage(pkg) {
  return pkg;
}

module.exports = { hooks: { readPackage } };
