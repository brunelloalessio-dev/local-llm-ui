// Creates the signing certificate `npm run installa` uses on this Mac. Run once; safe to run again.
// Why: macOS ties the Calendar permission to the app's signature. The «-» signature changes with
// every version, so the permission would be asked again each time; a fixed certificate keeps it.
// The certificate is self-made, lives in the login keychain and is valid for this Mac only.
// ! The private key stays in the keychain: nothing is written to the repository.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export const CERTIFICATE_NAME = 'Fioca firma locale'

/**
 * The hash of the certificate in the keychain, if it is there.
 *
 * @returns the SHA-1 as 40 hex digits, or null
 */
export function findCertificate() {
  try {
    const list = execFileSync('security', ['find-identity', '-p', 'codesigning'], { encoding: 'utf8' })
    const line = list.split('\n').find((row) => row.includes(`"${CERTIFICATE_NAME}"`))
    return line?.match(/\b[0-9A-F]{40}\b/)?.[0] ?? null
  } catch {
    return null
  }
}

/** Makes the certificate and puts it in the login keychain. */
function create() {
  const work = mkdtempSync(join(tmpdir(), 'fioca-cert-'))
  try {
    writeFileSync(
      join(work, 'request.cnf'),
      [
        '[req]',
        'distinguished_name=dn',
        'x509_extensions=v3',
        'prompt=no',
        '[dn]',
        `CN=${CERTIFICATE_NAME}`,
        '[v3]',
        'keyUsage=critical,digitalSignature',
        'extendedKeyUsage=critical,codeSigning',
        'basicConstraints=critical,CA:false'
      ].join('\n')
    )
    const key = join(work, 'key.pem')
    const certificate = join(work, 'certificate.pem')
    const bundle = join(work, 'bundle.p12')
    execFileSync(
      'openssl',
      [
        'req',
        '-x509',
        '-newkey',
        'rsa:2048',
        '-nodes',
        '-keyout',
        key,
        '-out',
        certificate,
        '-days',
        '3650',
        '-config',
        join(work, 'request.cnf')
      ],
      { stdio: 'ignore' }
    )
    // The password only protects this temporary file.
    execFileSync(
      'openssl',
      ['pkcs12', '-export', '-inkey', key, '-in', certificate, '-out', bundle, '-passout', 'pass:fioca'],
      { stdio: 'ignore' }
    )
    execFileSync('security', ['import', bundle, '-P', 'fioca', '-T', '/usr/bin/codesign'], { stdio: 'inherit' })
  } finally {
    rmSync(work, { recursive: true, force: true })
  }
}

if (process.argv[1] === new URL(import.meta.url).pathname) {
  if (process.platform !== 'darwin') {
    console.error('Il certificato serve solo sul Mac.')
    process.exit(1)
  }
  if (findCertificate()) {
    console.log(`Il certificato «${CERTIFICATE_NAME}» c'è già.`)
  } else {
    create()
    console.log(
      findCertificate() ? `Certificato «${CERTIFICATE_NAME}» creato.` : 'Non trovo il certificato dopo averlo creato.'
    )
  }
}
