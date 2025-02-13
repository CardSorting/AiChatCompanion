import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";
import { Helmet } from "react-helmet";
import { Link } from "wouter";

export default function NotFound() {
  return (
    <>
      <Helmet>
        <title>404 - Page Not Found | AI Character Chat</title>
        <meta name="description" content="Sorry, the page you're looking for cannot be found. Return to our AI character chat homepage." />
        <meta name="robots" content="noindex, follow" />
      </Helmet>

      <main className="min-h-screen w-full flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md mx-4">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center text-center">
              <AlertCircle className="h-12 w-12 text-red-500 mb-4" aria-hidden="true" />
              <h1 className="text-3xl font-bold text-gray-900 mb-2">404 - Page Not Found</h1>
              <p className="text-lg text-gray-600 mb-6">
                Sorry, the page you're looking for doesn't exist.
              </p>
              <Link href="/" className="text-primary hover:text-primary/90 underline">
                Return to Homepage
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
    </>
  );
}