/** Who runs the site and how to reach them, from the environment. Null until both are set. */
export function operator(): { name: string; email: string } | null {
  const name = process.env.OPERATOR_NAME?.trim();
  const email = process.env.OPERATOR_EMAIL?.trim();
  return name && email ? { name, email } : null;
}
