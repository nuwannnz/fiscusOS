import { useEffect, type ReactNode } from "react";
import { APP_NAME } from "./constants/shell.js";

export interface PageProps {
  readonly title: string;
  readonly children: ReactNode;
}

/** Every page has one heading, which also names the browser tab. */
export const Page = ({ title, children }: PageProps) => {
  useEffect(() => {
    document.title = title === APP_NAME ? title : `${title} · ${APP_NAME}`;
  }, [title]);
  return (
    <>
      <h1 className="text-title font-semibold">{title}</h1>
      {children}
    </>
  );
};
