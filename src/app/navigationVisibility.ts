export function shouldShowWorkerNavigation(pathname: string): boolean {
  return pathname === '/work' || pathname.startsWith('/work/');
}
