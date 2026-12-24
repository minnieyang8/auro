"use client";

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & { message: string };

export function ConfirmButton({ message, ...props }: Props) {
  return <button {...props} onClick={(e) => { if (!window.confirm(message)) e.preventDefault(); }} />;
}
