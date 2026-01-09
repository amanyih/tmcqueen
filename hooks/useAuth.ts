import { useAuthStore } from "@/store";

export const useAuth = () => {
	const { user, isAuthenticated, isLoading } = useAuthStore();

	return {
		user,
		isAuthenticated,
		loading: isLoading,
	};
};
