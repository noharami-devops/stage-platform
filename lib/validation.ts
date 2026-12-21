export type OfferInput = {
  title: string;
  description: string;
  location: string;
  deadline: string;
};
type OfferValidation =
  | { value: OfferInput; error?: never }
  | { error: string; value?: never };
/** Validate the shared POST/PUT contract without changing the database schema. */
export function validateOffer(
  body: unknown,
  now = new Date(),
): OfferValidation {
  if (!body || typeof body !== "object" || Array.isArray(body))
    return { error: "Invalid offer data" };
  const { title, description, location, deadline } = body as Record<
    string,
    unknown
  >;
  if (
    typeof title !== "string" ||
    typeof description !== "string" ||
    typeof location !== "string" ||
    typeof deadline !== "string" ||
    !title.trim() ||
    !description.trim() ||
    !location.trim() ||
    title.trim().length > 150 ||
    location.trim().length > 100 ||
    Buffer.byteLength(description, "utf8") > 65535
  )
    return { error: "Invalid offer data" };
  const date = new Date(deadline);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(deadline) ||
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== deadline ||
    deadline < now.toISOString().slice(0, 10)
  ) {
    return { error: "Invalid deadline" };
  }
  return {
    value: {
      title: title.trim(),
      description: description.trim(),
      location: location.trim(),
      deadline,
    },
  };
}
