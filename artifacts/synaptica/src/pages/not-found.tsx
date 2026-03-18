import { Layout } from "@/components/Layout";
import { AlertCircle } from "lucide-react";
import { Link } from "wouter";

export default function NotFound() {
  return (
    <Layout>
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center">
        <div className="w-24 h-24 rounded-full bg-destructive/20 border border-destructive/50 flex items-center justify-center mb-6">
          <AlertCircle className="w-12 h-12 text-destructive" />
        </div>
        <h1 className="text-4xl font-display font-bold mb-4">Neural Pathway Not Found</h1>
        <p className="text-muted-foreground text-lg mb-8 max-w-md">
          The sector you are trying to access does not exist in the current knowledge base.
        </p>
        <Link href="/" className="px-8 py-3 rounded-full bg-primary text-primary-foreground font-bold hover:shadow-[0_0_20px_rgba(0,255,255,0.4)] transition-all">
          Return to Dashboard
        </Link>
      </div>
    </Layout>
  );
}
