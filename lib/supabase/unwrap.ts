/**
 * Return a query's data, or throw if it failed.
 *
 * Use in cached (ISR) pages: throwing keeps the last good copy of the page,
 * while ignoring the error would cache an empty list or a 404.
 */
export function unwrap<T>(result: {
  data: T;
  error: { message: string } | null;
}): T {
  if (result.error) throw new Error(`Supabase: ${result.error.message}`);
  return result.data;
}
