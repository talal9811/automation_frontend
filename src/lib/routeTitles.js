export const PAGE_TITLE_MAP = {
  '/': 'Home',
  '/dashboard': 'Dashboard',
  '/upload': 'Upload Excel',
  '/uploaded-files': 'Uploaded Files',
  '/contacts': 'Contacts',
  '/templates': 'Email Templates',
  '/send-emails': 'Send Emails',
  '/email-logs': 'Email Logs',
  '/email-settings': 'Email Settings',
  '/calendly-settings': 'Calendly Email Template',
  '/cleanup': 'Cleanup',
  '/users': 'Users',
  '/admin/users': 'Users',
  '/profile': 'Profile',
  '/user': 'Home',
}

export function titleForPath(pathname) {
  if (PAGE_TITLE_MAP[pathname]) {
    return PAGE_TITLE_MAP[pathname]
  }
  if (pathname.startsWith('/uploaded-files/') && pathname.endsWith('/contacts')) {
    return 'File contacts'
  }
  return 'Automation'
}
