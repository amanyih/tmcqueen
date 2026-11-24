"use client";

import * as React from "react";
import { AuthProvider } from "@/features/shared/components/AuthProvider";
import { ThemeProvider } from "@/features/shared/components/theme-provider";
import { AlertProvider } from "./alert-provider";
import { ModalProvider } from "./modal-provider";
import { QueryProvider } from "./query-provider";

type ChildComponent = React.ComponentType<React.PropsWithChildren>;
type ThemeComponent = React.ComponentType<
	React.PropsWithChildren<{
		attribute: string;
		defaultTheme: string;
		enableSystem: boolean;
		disableTransitionOnChange: boolean;
	}>
>;

export const Providers = ({ children }: { children: React.ReactNode }) => {
	return React.createElement(
		ThemeProvider as ThemeComponent,
		{
			attribute: "class",
			defaultTheme: "system",
			enableSystem: true,
			disableTransitionOnChange: true,
		},
		// Query outside the toaster: toasts with actions use queries too.
		React.createElement(
			QueryProvider as ChildComponent,
			null,
			React.createElement(
				AlertProvider as ChildComponent,
				null,
				React.createElement(
					AuthProvider as ChildComponent,
					null,
					React.createElement(ModalProvider as ChildComponent, null, children),
				),
			),
		),
	);
};
