"use client";

import * as React from "react";
import { AuthProvider } from "@/features/shared/components/AuthProvider";
import { ThemeProvider } from "@/features/shared/components/theme-provider";
import { AlertProvider } from "./alert-provider";
import { ModalProvider } from "./modal-provider";
import { QueryProvider } from "./query-provider";

export const Providers = ({ children }: { children: React.ReactNode }) => {
	return React.createElement(
		ThemeProvider as React.ComponentType<any>,
		{
			attribute: "class",
			defaultTheme: "system",
			enableSystem: true,
			disableTransitionOnChange: true,
		},
		React.createElement(
			AlertProvider as React.ComponentType<any>,
			null,
			React.createElement(
				QueryProvider as React.ComponentType<any>,
				null,
				React.createElement(
					AuthProvider as React.ComponentType<any>,
					null,
					React.createElement(
						ModalProvider as React.ComponentType<any>,
						null,
						children,
					),
				),
			),
		),
	);
};
