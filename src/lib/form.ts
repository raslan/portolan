type HandleSubmit = (text: (name: string) => string, form: HTMLFormElement) => void;

/** Handles a form's submit without leaving the page, and hands over its text fields. */
export function onFormSubmit(handle: HandleSubmit) {
  return (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    handle((name) => {
      const value = data.get(name);
      return typeof value === "string" ? value : "";
    }, form);
  };
}
