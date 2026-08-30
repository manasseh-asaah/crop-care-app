// The name shown in the header and greeting: the readable part of the account
// email, since the app never asks a farmer to type a display name.

export function displayName(email: string | undefined): string | null {
  if (!email) return null;
  const handle = email.split('@')[0].split(/[._-]/)[0];
  return handle ? handle.charAt(0).toUpperCase() + handle.slice(1) : null;
}
