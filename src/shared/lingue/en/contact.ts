// The card of a contact, from a business card or a text.
import type { Testi } from '../it'

export const contact: Testi['contact'] = {
  title: 'Contact',
  name: 'Name',
  company: 'Company',
  role: 'Role',
  phone: 'Phone',
  email: 'Email',
  address: 'Address',
  site: 'Website',
  save: 'Download contact',
  copy: 'Copy',
  copied: 'Copied',
  hint: 'Check it before saving: a photo can be misread.',
  phoneGood: (number) => `Valid number: ${number}`,
  phoneBad: 'This number cannot exist: check it.',
  emailBad: 'This address does not look right.'
}
