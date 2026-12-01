import type { Row } from "@tanstack/react-table";
import type { MileagePointHistoryColumns } from "./columns.tsx";

import { useMemo } from "react";

import { useSuspenseQuery } from "@tanstack/react-query";
import {
	functionalUpdate,
	getCoreRowModel,
	getPaginationRowModel,
	useReactTable,
} from "@tanstack/react-table";
import { useNavigate } from "react-router";

import { MILEAGE_POINT_HISTORY_TYPE } from "@shared/api";
import {
	parseToFormattedDate,
	pickEnumValue,
	useClampPage,
	useListSearchParams,
} from "@shared/lib";
import { mileagePointHistoryQueries } from "@/entities/mileage-point-history";
import { DataTable } from "@/shared/ui";

import { columns } from "./columns";
import PointHistoryFilter from "./PointHistoryFilter";

const PAGE_SIZE = 10;
const FILTER_KEYS = ["type", "studentName"] as const;
const TYPE_VALUES = Object.values(MILEAGE_POINT_HISTORY_TYPE);

const ManagePointHistoriesTable = () => {
	const navigate = useNavigate();

	const { page, filters, filterKey, setPage, setFilters, resetFilters } =
		useListSearchParams(FILTER_KEYS);
	const type = pickEnumValue(filters.type, TYPE_VALUES);
	const pagination = { pageIndex: page - 1, pageSize: PAGE_SIZE };

	const {
		data: { data, meta },
	} = useSuspenseQuery(
		mileagePointHistoryQueries.getMileagePointHistoryList({
			page,
			limit: PAGE_SIZE,
			...(type && { type }),
			...(filters.studentName && { studentName: filters.studentName }),
		}),
	);

	const pageCount = Math.ceil((meta.total ?? 0) / PAGE_SIZE);
	useClampPage(page, pageCount, setPage);

	const transformedData = useMemo(
		() =>
			data.map((mileagePointHistory) => ({
				id: mileagePointHistory.id,
				mileageId: mileagePointHistory?.mileage?.id,
				studentName: mileagePointHistory?.mileage?.student?.name ?? "",
				studentId: mileagePointHistory?.mileage?.student?.student_id ?? "",
				walletAddress:
					mileagePointHistory?.mileage?.student?.wallet_address ?? "",
				type: mileagePointHistory.type,
				mileageTokenName: mileagePointHistory.mileage_token_name,
				mileageCategoryName: mileagePointHistory.mileage_category_name,
				mileageActivityName: mileagePointHistory.mileage_activity_name,
				mileagePoint: mileagePointHistory.mileage_point,
				createdAt: parseToFormattedDate(mileagePointHistory.created_at),
			})),
		[data],
	);

	const onRowClick = (row: Row<MileagePointHistoryColumns>) => {
		navigate(`/request/${row.original.mileageId}`);
	};

	const handleFilter = (filterValues: {
		type: MILEAGE_POINT_HISTORY_TYPE | "";
		studentName: string;
	}) => {
		setFilters(filterValues);
	};

	const table = useReactTable({
		data: transformedData,
		columns,
		pageCount,
		manualPagination: true,
		getCoreRowModel: getCoreRowModel(),
		getPaginationRowModel: getPaginationRowModel(),
		onPaginationChange: (updater) =>
			setPage(functionalUpdate(updater, pagination).pageIndex + 1),
		state: {
			pagination,
		},
		debugTable: true,
	});

	return (
		<div className="flex flex-col gap-4">
			<PointHistoryFilter
				key={filterKey}
				defaultValues={{ type: type ?? "", studentName: filters.studentName }}
				onFilter={handleFilter}
				onReset={resetFilters}
			/>
			<DataTable table={table} onRowClick={onRowClick} />
		</div>
	);
};

export default ManagePointHistoriesTable;
