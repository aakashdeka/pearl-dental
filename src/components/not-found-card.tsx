import { FileQuestion } from "lucide-react";
import Link from "next/link";
import { Button, Card, Empty } from "./ui/base";
export const NotFoundCard = ({ what, back }: { what: string; back: string }) => (
  <Card><Empty icon={FileQuestion} title={`This ${what} could not be found`} body="It may have been removed, or the demo data was reset." action={<Button asChild variant="outline"><Link href={back}>Go back to the list</Link></Button>} /></Card>
);
