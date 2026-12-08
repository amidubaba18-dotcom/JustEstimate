import Svg, { Circle, Path, Rect } from 'react-native-svg'

type IconProps = {
    size?: number
    color?: string
}

export function AllCategoryIcon({ size = 20, color = '#444441' }: IconProps) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Rect x="3" y="3" width="7" height="7" rx="1.5" stroke={color} strokeWidth="1.75" />
            <Rect x="14" y="3" width="7" height="7" rx="1.5" stroke={color} strokeWidth="1.75" />
            <Rect x="3" y="14" width="7" height="7" rx="1.5" stroke={color} strokeWidth="1.75" />
            <Rect x="14" y="14" width="7" height="7" rx="1.5" stroke={color} strokeWidth="1.75" />
        </Svg>
    )
}

export function PipeIcon({ size = 20, color = '#185FA5' }: IconProps) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Rect x="1" y="9" width="22" height="6" rx="3" fill={color} fillOpacity="0.15" stroke={color} strokeWidth="1.75" />
            <Rect x="1" y="10.5" width="22" height="1.5" fill={color} fillOpacity="0.25" />
            <Circle cx="4" cy="12" r="2.25" stroke={color} strokeWidth="1.5" />
            <Circle cx="20" cy="12" r="2.25" stroke={color} strokeWidth="1.5" />
        </Svg>
    )
}

export function FittingIcon({ size = 20, color = '#854F0B' }: IconProps) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path
                d="M6 4v8a4 4 0 0 0 4 4h8"
                stroke={color}
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <Circle cx="6" cy="4" r="2" fill={color} fillOpacity="0.25" stroke={color} strokeWidth="1.5" />
            <Circle cx="18" cy="16" r="2" fill={color} fillOpacity="0.25" stroke={color} strokeWidth="1.5" />
        </Svg>
    )
}

export function ValveIcon({ size = 20, color = '#3B6D11' }: IconProps) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Rect x="1" y="11" width="5" height="2" rx="1" fill={color} fillOpacity="0.2" stroke={color} strokeWidth="1.5" />
            <Rect x="18" y="11" width="5" height="2" rx="1" fill={color} fillOpacity="0.2" stroke={color} strokeWidth="1.5" />
            <Rect x="6" y="9" width="12" height="6" rx="1.5" fill={color} fillOpacity="0.15" stroke={color} strokeWidth="1.75" />
            <Path d="M12 9V4.5" stroke={color} strokeWidth="1.75" strokeLinecap="round" />
            <Path d="M9 4.5h6" stroke={color} strokeWidth="1.75" strokeLinecap="round" />
            <Circle cx="12" cy="4.5" r="1.5" fill={color} />
        </Svg>
    )
}

export function FixtureIcon({ size = 20, color = '#993C1D' }: IconProps) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path
                d="M8 3v3.5a4 4 0 0 0 8 0V3"
                stroke={color}
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <Path d="M12 10.5v5.5" stroke={color} strokeWidth="1.75" strokeLinecap="round" />
            <Path d="M9.5 16h5" stroke={color} strokeWidth="1.75" strokeLinecap="round" />
            <Path d="M8.5 19.5c0 1.1 1.57 2 3.5 2s3.5-.9 3.5-2" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
            <Circle cx="12" cy="3" r="1.25" fill={color} />
        </Svg>
    )
}

export function PumpHeaterIcon({ size = 20, color = '#9D174D' }: IconProps) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Rect x="5" y="3" width="11" height="15" rx="2" fill={color} fillOpacity="0.12" stroke={color} strokeWidth="1.75" />
            <Path d="M8 7h5M8 10h5M8 13h3" stroke={color} strokeWidth="1.25" strokeLinecap="round" />
            <Path d="M7 18v2.5h7V18" stroke={color} strokeWidth="1.75" strokeLinejoin="round" />
            <Path d="M10.5 18v2.5" stroke={color} strokeWidth="1.5" />
            <Circle cx="18.5" cy="8" r="2.75" stroke={color} strokeWidth="1.5" />
            <Path d="M17.25 8h2.5M18.5 6.75v2.5" stroke={color} strokeWidth="1.25" strokeLinecap="round" />
        </Svg>
    )
}

export function DrainageIcon({ size = 20, color = '#5B21B6' }: IconProps) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path d="M12 2v4.5" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
            <Path
                d="M12 6.5c0 3.5-5.5 3.5-5.5 7.5S12 17.5 12 21"
                stroke={color}
                strokeWidth="2.5"
                strokeLinecap="round"
                fill="none"
            />
            <Path d="M6.5 14h11" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
            <Path d="M17.5 14v4.5" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
            <Path d="M14.5 21.5h6" stroke={color} strokeWidth="1.75" strokeLinecap="round" />
        </Svg>
    )
}

export function ToolsIcon({ size = 20, color = '#047857' }: IconProps) {
    return (
        <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <Path
                d="M14.5 3.5l6 6-4.5 4.5-6-6 4.5-4.5z"
                fill={color}
                fillOpacity="0.15"
                stroke={color}
                strokeWidth="1.75"
                strokeLinejoin="round"
            />
            <Path d="M8 16l-3.5 3.5" stroke={color} strokeWidth="2" strokeLinecap="round" />
            <Path d="M5.5 19.5L3 22" stroke={color} strokeWidth="1.75" strokeLinecap="round" />
            <Circle cx="17.5" cy="6.5" r="2.25" stroke={color} strokeWidth="1.5" />
        </Svg>
    )
}

const ICON_MAP = {
    all: AllCategoryIcon,
    pipe: PipeIcon,
    fitting: FittingIcon,
    valve: ValveIcon,
    fixture: FixtureIcon,
    pump: PumpHeaterIcon,
    drainage: DrainageIcon,
    tools: ToolsIcon,
}

export type CategoryIconName = keyof typeof ICON_MAP

export function CategoryIcon({
    icon,
    size = 20,
    color,
}: {
    icon: CategoryIconName
    size?: number
    color: string
}) {
    const Icon = ICON_MAP[icon]
    return <Icon size={size} color={color} />
}
