import { create } from "zustand";
import type { User, UserData } from "@/types";

type AuthState = {
	user: User | null;
	userData: UserData | null;
	isAuthenticated: boolean;
	isLoading: boolean;
	/**
	 * A guest identity (no account) used to race from a link. Kept apart from
	 * `user`, so everything else still treats the visitor as signed out.
	 */
	guest: User | null;
};

type AuthActions = {
	login: (user: User) => void;
	logout: () => void;
	updateUserData: (userData: UserData) => void;
	setLoading: (isLoading: boolean) => void;
	setGuest: (guest: User | null) => void;
};

export const useAuthStore = create<AuthState & AuthActions>((set) => ({
	user: null,
	userData: null,
	isAuthenticated: false,
	isLoading: true, // Default to true initially until auth check completes
	guest: null,

	login: (user) =>
		set((_state) => ({ user, isAuthenticated: true, guest: null })),
	logout: () =>
		set((_state) => ({ user: null, isAuthenticated: false, guest: null })),
	updateUserData: (userData) => set((_state) => ({ userData })),
	setLoading: (isLoading) => set((_state) => ({ isLoading })),
	setGuest: (guest) =>
		set((_state) => ({ guest, user: null, isAuthenticated: false })),
}));
