import { auth } from "@/server/auth/auth";

// Routes HTTP de Better Auth (/api/auth/*). Elles serviront aussi à la future app mobile.
export async function GET(request: Request) {
  return auth().handler(request);
}

export async function POST(request: Request) {
  return auth().handler(request);
}
