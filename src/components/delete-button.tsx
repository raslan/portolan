import { Trash2Icon } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

interface DeleteButtonProps {
  /** What the button does, such as "Delete". */
  action?: string;
  name: string;
  /** What happens, said before the owner confirms. */
  consequence: string;
  onDelete: () => void;
}

/** Asks before deleting something, because a deletion reaches every machine. */
export function DeleteButton({
  action = "Delete",
  name,
  consequence,
  onDelete,
}: DeleteButtonProps) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="ghost" size="icon" aria-label={`${action} ${name}`}>
          <Trash2Icon />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>
          {action} {name}?
        </AlertDialogTitle>
        <AlertDialogDescription>{consequence}</AlertDialogDescription>
        <div className="flex flex-wrap justify-end gap-2">
          <AlertDialogCancel>Keep it</AlertDialogCancel>
          <AlertDialogAction onClick={onDelete}>{action}</AlertDialogAction>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
