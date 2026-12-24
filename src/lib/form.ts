/** Handles a form's submit without leaving the page, and hands over its text fields. */
export function onFormSubmit(handle: (text: (name: string) => string) => void) {
  return (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    handle((name) => {
      const value = data.get(name);
      return typeof value === "string" ? value : "";
    });
  };
}
