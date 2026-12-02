import { Link, useLocation } from "react-router";

import { cn } from "@/shared/lib/style";

type SidebarMenu = {
	name: string;
	path?: string;
	subMenu?: SubMenu[];
};

type SubMenu = {
	name: string;
	path: string;
};

const SIDEBAR_MENU: SidebarMenu[] = [
	{
		name: "마일리지 토큰",
		subMenu: [
			{
				name: "토큰 배포",
				path: "/create-token",
			},
			{
				name: "토큰 관리",
				path: "/manage-token",
			},
		],
	},
	{
		name: "마일리지 배점 항목",
		path: "/manage-rubric",
	},
	{
		name: "학생 관리",
		path: "/student",
	},
	{
		name: "신청 내역",
		path: "/request",
	},
	{
		name: "마일리지 지급 내역",
		path: "/point-histories",
	},
	{
		name: "마일리지 보유 현황",
		path: "/mileage-holdings",
	},
	{
		name: "지갑 분실 요청",
		path: "/wallet-change",
	},
];

export function Sidebar() {
	return (
		<div className="sticky top-[73px] z-40 w-50 h-[calc(100vh-73px)] px-6 pt-12 overflow-x-hidden overflow-y-auto border-r border-slate-200 bg-white">
			<div className="flex flex-col gap-6">
				{SIDEBAR_MENU.map((menu) => (
					<Menu menu={menu} />
				))}
			</div>
		</div>
	);
}

//TODO: 하위 페이지 접속시에도 선택되었다는 UI 표시되도록 수정
function Menu({ menu }: { menu: SidebarMenu }) {
	const pathname = useLocation().pathname;

	return (
		<div className="flex flex-col">
			{menu.path ? (
				<Link
					className={cn(
						"text-sm font-semibold",
						pathname.includes(menu.path)
							? "text-index font-bold"
							: "text-black",
					)}
					to={menu.path}
				>
					{menu.name}
				</Link>
			) : (
				<span className="text-sm font-semibold">{menu.name}</span>
			)}
			{menu.subMenu && <SubMenu subMenu={menu.subMenu} />}
		</div>
	);
}

function SubMenu({ subMenu }: { subMenu: SubMenu[] }) {
	const pathname = useLocation().pathname;

	return (
		<ul className="flex flex-col gap-2 mt-2 border-l-2 border-slate-200">
			{subMenu.map((subMenu, index) => (
				<li key={index} className="relative flex items-center pl-4">
					<Link
						className={cn(
							"text-sm font-medium text-slate-500 before:absolute before:top-1/2 before:-left-[1.8px] before:h-5 before:w-[2px] before:-translate-y-1/2 before:bg-index hover:text-index",
							subMenu.path === pathname
								? "text-index font-bold"
								: "before:hidden",
						)}
						to={subMenu.path}
					>
						{subMenu.name}
					</Link>
				</li>
			))}
		</ul>
	);
}
