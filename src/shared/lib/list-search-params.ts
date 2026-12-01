import { useEffect } from "react";

import { useSearchParams } from "react-router";

const PAGE_KEY = "page";

const parsePage = (value: string | null) => {
	const page = Number(value);
	return Number.isInteger(page) && page >= 1 ? page : 1;
};

/**
 * 목록 페이지의 페이지 번호와 검색 조건을 URL 쿼리스트링에 저장한다.
 * 상세 페이지로 이동했다가 뒤로가기를 해도 검색 조건과 페이지가 유지되고,
 * 검색/페이지 이동이 브라우저 히스토리에 남는다.
 *
 * - page: 1부터 시작 (1페이지는 URL에서 생략)
 * - filters: filterKeys에 해당하는 쿼리 값 (없으면 빈 문자열)
 */
const useListSearchParams = <K extends string>(filterKeys: readonly K[]) => {
	const [searchParams, setSearchParams] = useSearchParams();

	const page = parsePage(searchParams.get(PAGE_KEY));

	const filters = Object.fromEntries(
		filterKeys.map((key) => [key, searchParams.get(key) ?? ""]),
	) as Record<K, string>;

	// 검색 조건이 바뀌었을 때 필터 입력 컴포넌트를 다시 초기화하기 위한 key
	const filterKey = filterKeys.map((key) => `${key}=${filters[key]}`).join("&");

	const navigateIfChanged = (
		next: URLSearchParams,
		options?: { replace?: boolean },
	) => {
		if (next.toString() === searchParams.toString()) return;
		setSearchParams(next, options);
	};

	const setPage = (nextPage: number, options?: { replace?: boolean }) => {
		const next = new URLSearchParams(searchParams);
		if (nextPage <= 1) {
			next.delete(PAGE_KEY);
		} else {
			next.set(PAGE_KEY, String(nextPage));
		}
		navigateIfChanged(next, options);
	};

	// 검색 조건이 바뀌면 1페이지부터 보여준다.
	const setFilters = (nextFilters: Partial<Record<K, string>>) => {
		const next = new URLSearchParams();
		filterKeys.forEach((key) => {
			const value = nextFilters[key]?.trim();
			if (value) next.set(key, value);
		});
		navigateIfChanged(next);
	};

	const resetFilters = () => navigateIfChanged(new URLSearchParams());

	return { page, filters, filterKey, setPage, setFilters, resetFilters };
};

/**
 * 승인/삭제 등으로 데이터가 줄어 현재 페이지가 범위를 벗어나면 마지막 페이지로 이동한다.
 * (예: 마지막 페이지의 유일한 항목을 승인하고 뒤로가기 한 경우)
 */
const useClampPage = (
	page: number,
	pageCount: number,
	setPage: (page: number, options?: { replace?: boolean }) => void,
) => {
	const lastPage = Math.max(pageCount, 1);
	useEffect(() => {
		if (page > lastPage) setPage(lastPage, { replace: true });
	}, [page, lastPage, setPage]);
};

/** URL 값이 허용된 enum 값일 때만 반환한다. */
const pickEnumValue = <T extends string>(
	value: string,
	allowed: readonly T[],
): T | undefined =>
	(allowed as readonly string[]).includes(value) ? (value as T) : undefined;

export { useListSearchParams, useClampPage, pickEnumValue };
