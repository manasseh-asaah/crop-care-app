/**
 * Ambient declarations for CSS imports used by the Expo template (web).
 * Keeps `tsc --noEmit` green for `@/global.css` and `*.module.css` imports.
 */
declare module '*.css';
declare module '*.module.css' {
  const classes: { readonly [key: string]: string };
  export default classes;
}
