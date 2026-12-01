import type { Row } from "@tanstack/react-table";
import type { StudentColumns } from "./columns";

import { useMemo } from "react";

import { useSuspenseQuery } from "@tanstack/react-query";
import {
	functionalUpdate,
	getCoreRowModel,
	getPaginationRowModel,
	useReactTable,
} from "@tanstack/react-table";
import { useNavigate } from "react-router";

import { studentQueries } from "@entities/student/index.ts";
import { useClampPage, useListSearchParams } from "@shared/lib";
import { DataTable } from "@/shared/ui";

import { columns } from "./columns";
import StudentFilter from "./StudentFilter";

const PAGE_SIZE = 10;
const FILTER_KEYS = ["name"] as const;

const ManageStudentTable = () => {
	const navigate = useNavigate();

	const { page, filters, filterKey, setPage, setFilters, resetFilters } =
		useListSearchParams(FILTER_KEYS);
	const pagination = { pageIndex: page - 1, pageSize: PAGE_SIZE };

	const {
		data: { data, meta },
	} = useSuspenseQuery(
		studentQueries.getStudentList({
			page,
			limit: PAGE_SIZE,
			...(filters.name && { name: filters.name }),
		}),
	);

	const pageCount = Math.ceil((meta.total ?? 0) / PAGE_SIZE);
	useClampPage(page, pageCount, setPage);

	const transformedData = useMemo(
		() =>
			data.map((student) => ({
				studentId: student.student_id,
				studentName: student.name,
				department: student.department,
				email: student.email,
				walletAddress: student.wallet_address,
			})),
		[data],
	);

	const onRowClick = (row: Row<StudentColumns>) => {
		navigate(`/student/${row.original.studentId}`);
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

	const handleFilter = (filterValues: { studentName: string }) => {
		setFilters({ name: filterValues.studentName });
	};

	return (
		<div className="flex flex-col gap-4">
			<StudentFilter
				key={filterKey}
				defaultValues={{ studentName: filters.name }}
				onFilter={handleFilter}
				onReset={resetFilters}
			/>
			<DataTable table={table} onRowClick={onRowClick} />
		</div>
	);
};

export default ManageStudentTable;
