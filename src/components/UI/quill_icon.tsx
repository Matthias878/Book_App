// path: src/components/UI/quill_icon.tsx
import Svg, { Path } from 'react-native-svg';

type QuillIconProps = {
    size: number;
    color: string;
};

/** "quill-writing" from Lucide, which lucide-react-native does not contain yet. */
export function QuillIcon({ size, color }: QuillIconProps) {
    return (
        <Svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke={color}
            strokeWidth={1.25}
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <Path d="M2 15.5c2.6-1 4.9-4.3 4.7-6.7-.2-1.5-1.6-1.2-2 .3-.7 2.8-.4 6.4.9 6.4 1.2 0 1.4-2.2 2.3-2.2s.6 2.2 1.6 2.2c.6 0 1-.3 1.5-.8" />
            <Path d="M2.5 21.5C5 19.3 8.5 18.5 12.5 19l6.3-12" />
            <Path d="M15 14.3C13.3 9 16 3.5 22 2c.6 3.2.3 5.8-.7 8l-2.1.3.8 1.6c-1.3 1.5-2.9 2.3-5 2.4" />
        </Svg>
    );
}
