// path: src/components/UI/hammock_icon.tsx
import Svg, { Circle, Path } from 'react-native-svg';

type HammockIconProps = {
    width: number;
    color: string;
};

/** Someone who reads a book in a hammock. */
export function HammockIcon({ width, color }: HammockIconProps) {
    return (
        <Svg
            width={width}
            height={width * 0.8}
            viewBox="0 0 120 96"
            fill="none"
            stroke={color}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            {/* Hammock */}
            <Path d="M6 6C9 56 31 88 60 88S111 56 114 6" />
            <Path d="M6 6C9 20 13.5 29 19 35.5M29 46.5C35 60 46 66 60 66C86 66 108 44 114 6" />

            {/* Reader */}
            <Circle cx={29} cy={36} r={9.5} />
            <Path d="M38.5 41C43 42 46 44 49 48" />
            <Path d="M66 64C72 56 76 45 82 43C86 42 90 47 94.5 50" />

            {/* Book */}
            <Path d="M53 26L63 31L73 27L69 49L59 54L49 48ZM63 31L59 54" />
        </Svg>
    );
}
