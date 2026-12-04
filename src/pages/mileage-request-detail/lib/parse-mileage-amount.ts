/**
 * 마일리지 수량 입력값을 0 이상의 정수로 변환한다. 유효하지 않으면 null을 반환한다.
 *
 * Number("") === 0 이므로 isNaN만으로는 빈 값을 걸러낼 수 없다.
 * 음수, 소수, 지수(1e3)·16진수(0x10) 표기, 안전 정수 범위를 넘는 값도 거부한다.
 */
export const parseMileageAmount = (input: string): number | null => {
	const trimmed = input.trim();
	if (!/^\d+$/.test(trimmed)) {
		return null;
	}
	const value = Number(trimmed);
	return Number.isSafeInteger(value) ? value : null;
};
