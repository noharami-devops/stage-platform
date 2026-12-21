export type Role = "STUDENT" | "COMPANY" | "ADMIN";
export type User = {
  id: number;
  name: string;
  email: string;
  token: string;
  role: Role;
};
export type Offer = {
  id: number;
  title: string;
  description: string;
  location: string;
  deadline: string;
  company_id: number;
  company_name: string;
};
export type Application = {
  id: number;
  offer_id: number;
  student_id: number;
  student_name: string;
  student_email: string;
  offer_title: string;
  location: string;
  company_id: number;
  company_name: string;
  status: "PENDING" | "ACCEPTED" | "REJECTED";
};
export type Convention = Omit<Application, "status"> & {
  application_id: number;
  status: "PENDING" | "VALIDATED" | "REJECTED";
};
export type Dashboard = {
  role: Role;
  offers: { total: number; open: number; expired: number };
  applications: {
    total: number;
    pending: number;
    accepted: number;
    rejected: number;
  };
  conventions: {
    total: number;
    pending: number;
    validated: number;
    rejected: number;
  };
  users?: {
    total: number;
    students: number;
    companies: number;
    administrators: number;
  };
};
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
export async function api<T>(
  path: string,
  token?: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const response = await fetch("/api/" + path, {
    method,
    cache: "no-store",
    headers: {
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const json = await response.json().catch(() => null);
  if (!response.ok)
    throw new ApiError(json?.error || "Request failed", response.status);
  return json as T;
}
const errors: Record<string, string> = {
  "Invalid credentials": "Adresse e-mail ou mot de passe incorrect.",
  "Invalid email or password": "Vérifiez vos identifiants.",
  "All fields are required": "Tous les champs sont obligatoires.",
  "Invalid role": "Type de compte non autorisé.",
  "Invalid name or email": "Vérifiez votre nom et votre adresse e-mail.",
  "Password must contain at least 8 characters and at most 72 bytes":
    "Le mot de passe doit contenir au moins 8 caractères et au plus 72 octets.",
  "Application already processed": "Cette candidature a déjà été traitée.",
  "Convention already processed": "Cette convention a déjà été traitée.",
  "Invalid registration data": "Vérifiez les informations saisies.",
  "Email already exists": "Cette adresse est déjà utilisée.",
  Unauthorized: "Veuillez vous reconnecter.",
  Forbidden: "Vous ne disposez pas de cette autorisation.",
  "Invalid offer data": "Les informations de l’offre sont invalides.",
  "Invalid deadline": "La date limite doit être aujourd’hui ou ultérieure.",
  "You have already applied to this offer": "Vous avez déjà postulé.",
  "Convention already exists": "Une convention existe déjà.",
  "Application must be accepted first": "La candidature doit être acceptée.",
  "Cannot delete an offer with applications":
    "Impossible de supprimer une offre ayant des candidatures.",
  "Application deadline exceeded": "La date limite est dépassée.",
  "Internal server error": "Erreur du serveur. Réessayez plus tard.",
};
export function message(error: unknown) {
  return error instanceof Error
    ? errors[error.message] || error.message
    : "Une erreur est survenue.";
}
