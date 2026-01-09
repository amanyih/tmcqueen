import { create } from "zustand";
import type { User, UserData } from "@/types";

type AuthState = {
	user: User | null;
	userData: UserData | null;
	isAuthenticated: boolean;
	isLoading: boolean;
};

type AuthActions = {
	login: (user: User) => void;
	logout: () => void;
	updateUserData: (userData: UserData) => void;
	setLoading: (isLoading: boolean) => void;
};

export const useAuthStore = create<AuthState & AuthActions>((set) => ({
	user: null,
	userData: null,
	isAuthenticated: false,
	isLoading: true, // Default to true initially until auth check completes

	login: (user) => set((_state) => ({ user, isAuthenticated: true })),
	logout: () => set((_state) => ({ user: null, isAuthenticated: false })),
	updateUserData: (userData) => set((_state) => ({ userData })),
	setLoading: (isLoading) => set((_state) => ({ isLoading })),
}));
