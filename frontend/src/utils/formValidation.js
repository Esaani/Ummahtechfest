const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MARKUP_RE = /<\s*\/?\s*[a-zA-Z!?]|javascript\s*:|data\s*:\s*text\/html/i
// eslint-disable-next-line no-control-regex
const CONTROL_RE = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/

export function isValidEmail(email) {
  const v = (email || '').trim()
  return v.length <= 254 && !v.includes('..') && EMAIL_RE.test(v)
}

/** Returns an error message when the text has markup/script or control characters, else ''. */
export function unsafeTextError(value) {
  const v = String(value ?? '')
  if (MARKUP_RE.test(v)) return 'Remove HTML or script from this field.'
  if (CONTROL_RE.test(v)) return 'This field contains invalid characters.'
  return ''
}

/** Adds a markup error for each listed field of `values` that has one (does not overwrite an existing error). */
export function addUnsafeTextErrors(errors, values, keys) {
  keys.forEach((key) => {
    if (errors[key]) return
    const msg = unsafeTextError(values[key])
    if (msg) errors[key] = msg
  })
  return errors
}

export function validatePersonName(name, label = 'Name') {
  const v = (name || '').trim()
  if (v.length < 2) return `${label} must be at least 2 characters.`
  if (v.length > 120) return `${label} is too long.`
  const letters = [...v].filter((ch) => /\p{L}/u.test(ch)).length
  if (letters < 2 || [...v].some((ch) => !/\p{L}/u.test(ch) && !" .,'’-".includes(ch))) {
    return `${label} can only contain letters, spaces, apostrophes and hyphens.`
  }
  return ''
}

const CV_TYPES = /\.(pdf|doc|docx)$/i
const IMAGE_TYPES = /\.(jpe?g|png|webp)$/i

export function validateCvFile(file) {
  if (!file) return 'Upload your CV/Resume (PDF or Word).'
  if (!CV_TYPES.test(file.name || '')) return 'CV must be a PDF or Word document.'
  if (file.size > 10 * 1024 * 1024) return 'CV must be 10 MB or smaller.'
  return ''
}

export function validatePhotoFile(file) {
  if (!file) return 'Upload a photo.'
  if (!IMAGE_TYPES.test(file.name || '') || (file.type && !file.type.startsWith('image/'))) {
    return 'Photo must be a JPG, PNG or WebP image.'
  }
  if (file.size > 5 * 1024 * 1024) return 'Photo must be 5 MB or smaller.'
  return ''
}

export function validateSponsorInquiry(form) {
  const errors = {}
  const nameErr = validatePersonName(form.full_name, 'Full name')
  if (nameErr) errors.full_name = nameErr
  if ((form.company_name || '').trim().length < 2) errors.company_name = 'Company name is required.'
  if (!isValidEmail(form.email)) errors.email = 'Enter a valid email address.'
  if (form.phone && !/^\+?[\d\s\-().]{7,25}$/.test(form.phone.trim())) errors.phone = 'Enter a valid phone number.'
  return addUnsafeTextErrors(errors, form, ['company_name', 'requirements'])
}

export function validateWaitlist(form) {
  const errors = {}
  const nameErr = validatePersonName(form.full_name, 'Full name')
  if (nameErr) errors.full_name = nameErr
  if (!isValidEmail(form.email)) errors.email = 'Enter a valid email address.'
  if (form.phone && !/^\+?[\d\s\-().]{7,25}$/.test(form.phone.trim())) errors.phone = 'Enter a valid phone number.'
  return addUnsafeTextErrors(errors, form, ['organisation'])
}

export function validateSpeakerStep1(data) {
  const errors = {}
  const nameErr = validatePersonName(data.fullName, 'Full name')
  if (nameErr) errors.fullName = nameErr
  if (!isValidEmail(data.email)) errors.email = 'Enter a valid email address.'
  if (!data.roleKey) {
    errors.roleKey = 'Select the role that best describes you.'
  } else if (data.roleKey === 'other' && (data.roleCustom || '').trim().length < 2) {
    errors.roleKey = 'Please describe your role.'
  }
  if ((data.organization || '').trim().length < 2) errors.organization = 'Organization is required.'
  if ((data.occupation || '').trim().length < 2) errors.occupation = 'Occupation is required.'
  if ((data.bio || '').trim().length < 40) errors.bio = 'Bio must be at least 40 characters.'
  if (!data.profilePhoto) errors.profilePhoto = 'Upload a professional headshot.'
  if (!data.cv) errors.cv = 'Upload your CV/Resume.'
  else if (validateCvFile(data.cv)) errors.cv = validateCvFile(data.cv)
  if (data.profilePhoto && validatePhotoFile(data.profilePhoto)) errors.profilePhoto = validatePhotoFile(data.profilePhoto)
  return addUnsafeTextErrors(errors, data, ['roleCustom', 'organization', 'occupation', 'bio'])
}

export function validateSpeakerStep2(data) {
  const errors = {}
  if ((data.sessionTitle || '').trim().length < 5) errors.sessionTitle = 'Session title must be at least 5 characters.'
  if (!data.track) errors.track = 'Select a track.'
  if (!data.format) errors.format = 'Select a session format.'
  if ((data.abstract || '').trim().length < 80) errors.abstract = 'Abstract must be at least 80 characters.'
  if ((data.keyTakeaways || '').trim().length < 20) errors.keyTakeaways = 'Key takeaways must be at least 20 characters.'
  return addUnsafeTextErrors(errors, data, ['sessionTitle', 'abstract', 'keyTakeaways'])
}

// Same pattern as the API, so nothing it accepts is refused here.
const PHONE_RE = /^\+?[\d\s\-().]{7,25}$/

/** Empty is fine: whether a field is required is a separate check. */
export function phoneError(value) {
  const v = (value || '').trim()
  return !v || PHONE_RE.test(v) ? '' : 'Enter a valid phone number.'
}

export function webLinkError(value) {
  const v = (value || '').trim()
  if (!v) return ''
  try {
    const url = new URL(v)
    const hasHost = url.hostname.includes('.') || url.hostname === 'localhost'
    if (/^https?:\/\//i.test(v) && !/\s/.test(v) && hasHost) return ''
  } catch {
    // not a link at all
  }
  return 'Enter a full link starting with https://'
}

/** For image and video addresses, which may also be a path on this site. */
export function assetLinkError(value) {
  const v = (value || '').trim()
  if (v.startsWith('/') && !/\s/.test(v)) return ''
  return webLinkError(v) && 'Enter a link starting with https://, or a path starting with /'
}

/** `ref={validity(message)}` blocks the form's own submit with that message; '' clears it. */
export const validity = (message) => (element) => {
  element?.setCustomValidity(message)
}
