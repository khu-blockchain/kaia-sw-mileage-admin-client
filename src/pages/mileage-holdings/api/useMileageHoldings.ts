import type { Address, ContractFunctionArgs } from "@kaiachain/viem-ext";
import type { Student } from "@shared/api";

import { useSuspenseQuery } from "@tanstack/react-query";
import { zeroAddress } from "viem";

import {
	ContractEnum,
	STUDENT_MANAGER_CONTRACT_ADDRESS,
	useKaiaClient,
	useKaiaContract,
} from "@features/kaia";
import { studentApi } from "@shared/api";
import { isSameAddress } from "@shared/lib/web3";

/** getRankingRange 한 번에 읽을 개수 */
const CHAIN_PAGE_SIZE = 100n;
/** 학생 목록 API 한 번에 읽을 개수 */
const STUDENT_PAGE_SIZE = 100;

type RankingEntry = {
	account: Address;
	balance: bigint;
};

export type MileageHolder = {
	rank: number;
	account: Address;
	balance: bigint;
	student: Student | null;
};

export type MileageHoldings = {
	blockNumber: bigint;
	token: { address: Address; name: string; symbol: string } | null;
	totalSupply: bigint;
	holders: MileageHolder[];
	registeredStudentCount: number;
};

export const mileageHoldingsQueries = {
	all: () => ["mileage-holdings"] as const,
};

const fetchAllStudents = async () => {
	const students: Student[] = [];
	let total = 0;

	for (let page = 1; ; page++) {
		const { data, meta } = await studentApi.getStudentList({
			page,
			limit: STUDENT_PAGE_SIZE,
		});
		students.push(...data);
		total = meta.total;

		if (data.length < STUDENT_PAGE_SIZE || page * STUDENT_PAGE_SIZE >= total) {
			break;
		}
	}

	return { students, total };
};

/** 동점자는 같은 순위 (예: 1, 2, 2, 4) */
const withRank = (ranking: RankingEntry[]) => {
	let prevRank = 0;
	return ranking.map((entry, index) => {
		const rank =
			index > 0 && ranking[index - 1].balance === entry.balance
				? prevRank
				: index + 1;
		prevRank = rank;
		return { ...entry, rank };
	});
};

export const useMileageHoldings = () => {
	const { publicClient } = useKaiaClient();
	const { call } = useKaiaContract();

	/**
	 * 모든 체인 조회를 같은 블록에 고정해서, 나눠 읽는 도중 잔액이 바뀌어도
	 * 순위 목록에 중복/누락이 생기지 않고 totalSupply와도 어긋나지 않게 함.
	 *
	 * 주의: RPC 노드는 최근 128블록(약 2분)의 상태만 보관하므로, 블록을 고정한 뒤의
	 * 조회는 체인 조회만 연속으로 수행해야 함 (서버 API 호출을 사이에 끼우지 말 것).
	 * 범위를 벗어나 실패해도 React Query 재시도 때 새 블록으로 다시 읽음.
	 */
	const fetchChainHoldings = async () => {
		const blockNumber = await publicClient.getBlockNumber();

		const tokenAddress = (await call({
			contractType: ContractEnum.STUDENT_MANAGER,
			contractAddress: STUDENT_MANAGER_CONTRACT_ADDRESS,
			method: "mileageToken",
			args: [],
			blockNumber,
		})) as Address;

		if (isSameAddress(tokenAddress, zeroAddress)) {
			return { blockNumber, token: null, totalSupply: 0n, ranking: [] };
		}

		const readToken = (method: string, args: ContractFunctionArgs = []) =>
			call({
				contractType: ContractEnum.SW_MILEAGE_TOKEN,
				contractAddress: tokenAddress,
				method,
				args,
				blockNumber,
			});

		const [name, symbol, totalSupply, listLength] = (await Promise.all([
			readToken("name"),
			readToken("symbol"),
			readToken("totalSupply"),
			readToken("getListLength"),
		])) as [string, string, bigint, bigint];

		// 토큰 컨트랙트의 정렬 리스트(잔액 내림차순)를 구간별로 읽음. from/to는 1부터, 양끝 포함
		const ranking: RankingEntry[] = [];
		for (let from = 1n; from <= listLength; from += CHAIN_PAGE_SIZE) {
			const end = from + CHAIN_PAGE_SIZE - 1n;
			const to = end < listLength ? end : listLength;
			const page = (await readToken("getRankingRange", [
				from,
				to,
			])) as RankingEntry[];
			ranking.push(...page);
		}

		return {
			blockNumber,
			token: { address: tokenAddress, name, symbol },
			totalSupply,
			ranking,
		};
	};

	return useSuspenseQuery({
		queryKey: mileageHoldingsQueries.all(),
		queryFn: async (): Promise<MileageHoldings> => {
			const [
				{ blockNumber, token, totalSupply, ranking },
				{ students, total: registeredStudentCount },
			] = await Promise.all([fetchChainHoldings(), fetchAllStudents()]);

			const studentByAddress = new Map(
				students
					.filter((student) => student.wallet_address)
					.map((student) => [student.wallet_address.toLowerCase(), student]),
			);

			return {
				blockNumber,
				token,
				totalSupply,
				holders: withRank(ranking).map((entry) => ({
					...entry,
					student: studentByAddress.get(entry.account.toLowerCase()) ?? null,
				})),
				registeredStudentCount,
			};
		},
	});
};
