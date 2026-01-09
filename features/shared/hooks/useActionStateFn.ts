import { useCallback, useState } from "react";

// biome-ignore lint/complexity/noBannedTypes: Function generic type
function useActionStateFn(actionFunction: Function) {
	const [isLoading, setIsLoading] = useState(false);
	const [isSuccess, setIsSuccess] = useState(false);
	// biome-ignore lint/suspicious/noExplicitAny: State unknown
	const [state, setState] = useState<any>(null);

	const execute = useCallback(
		// biome-ignore lint/suspicious/noExplicitAny: Args unknown
		async (...args: any) => {
			setIsLoading(true);
			setIsSuccess(false);
			setState(null);

			const result = await actionFunction(...args);
			if (result.errors) {
				setIsSuccess(false);
			} else {
				setIsSuccess(true);
			}
			setState(result);
			setIsLoading(false);

			return result;
		},
		[actionFunction],
	);

	return { execute, isLoading, isSuccess, state };
}

export default useActionStateFn;
