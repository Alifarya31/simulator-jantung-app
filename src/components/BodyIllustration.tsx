import { LAMP_POINTS } from "@/lib/constants";

// Ilustrasi dan titik berada dalam SATU SVG (viewBox tetap 460×600),
// sehingga titik selalu ikut terskala bersama jantung saat layar berubah ukuran.
const WIDTH = 460;
const HEIGHT = 600;
const POINT_R = 20; // diameter 40 (dalam koordinat grup jantung)

// Jantung + titik 1-4 = SATU grup yang diskalakan & digeser bersama.
// Kotak jantung asli ±x 190-320, y 102-318 (lebar 130). Skala 0.75 →
// lebar ±98 (±26% lebar badan 44-416). Atas di rusuk 1-2, apeks di rusuk
// 4-5, ±1/3 jantung menumpang di tulang dada, sisanya ke kiri pasien.
// Jantung dimiringkan (berlawanan jarum jam) agar apeks mengarah ke kiri
// bawah pasien, seperti posisi anatomis.
// POSISI SEBELUMNYA (tegak) — untuk kembali, pakai:
//   HEART_TX = 57.5, HEART_TY = 78.5, HEART_ROTATE = 0
const HEART_SCALE = 0.75;
const HEART_TX = 57.5;
const HEART_TY = 64.5; // sebelumnya 78.5 (dinaikkan 14)
const HEART_ROTATE = 0; // derajat; 0 = tegak (coba miring: TX 65.5, TY 86.5, ROTATE -14)
const HEART_PIVOT = { x: 255, y: 210 }; // kira-kira pusat gambar jantung
const HEART_TRANSFORM = `translate(${HEART_TX} ${HEART_TY}) scale(${HEART_SCALE}) rotate(${HEART_ROTATE} ${HEART_PIVOT.x} ${HEART_PIVOT.y})`;

// Posisi titik auskultasi (koordinat awal, relatif ke gambar jantung)
const POINT_POSITIONS: Record<number, { cx: number; cy: number }> = {
  1: { cx: 198, cy: 168 }, // Aorta
  2: { cx: 262, cy: 168 }, // Pulmonal
  3: { cx: 252, cy: 246 }, // Trikuspid
  4: { cx: 296, cy: 300 }, // Mitral / apeks
};

// Warna siluet badan & tulang
const BODY_FILL = "#d6d3cd";
const BODY_STROKE = "#64748b";
const BONE = "#9aa7b8";
const MID_X = WIDTH / 2; // garis tengah badan = posisi tulang dada

// Siluet manekin (path lama): leher, bahu melengkung, lengan atas terpotong
// miring di sekitar siku, badan menyempit ke bawah.
const BODY_PATH =
  "M196 0 C196 34 200 56 192 72 C178 92 120 96 88 112 C56 128 48 162 44 206 L26 380 L68 388 L96 236 C102 292 108 340 110 384 C111 450 104 530 102 600 L358 600 C356 530 349 450 350 384 C352 340 358 292 364 236 L392 388 L434 380 L416 206 C412 162 404 128 372 112 C340 96 282 92 268 72 C260 56 264 34 264 0 Z";

// 5 pasang tulang rusuk: dari tulang dada melengkung ke bawah sampai dekat
// sisi badan, makin ke bawah makin lebar.
const RIBS = [0, 1, 2, 3, 4].map((i) => {
  const y = 142 + i * 42;
  const startX = MID_X - 12;
  const endX = 122 - i * 5;
  const endY = y + 40 + i * 4;
  const mirror = (x: number) => WIDTH - x;
  const pts = [startX, y, startX - 56, y - 18, endX + 6, y - 6, endX, endY];
  const left = `M${pts[0]} ${pts[1]} C${pts[2]} ${pts[3]} ${pts[4]} ${pts[5]} ${pts[6]} ${pts[7]}`;
  const right = `M${mirror(pts[0])} ${pts[1]} C${mirror(pts[2])} ${pts[3]} ${mirror(pts[4])} ${pts[5]} ${mirror(pts[6])} ${pts[7]}`;
  return { left, right };
});

// Tulang dada: dari bawah pangkal leher sampai sekitar rusuk ke-5.
const STERNUM_TOP = 100;
const STERNUM_BOTTOM = 328;
const STERNUM_FILL = "#cdd3db";

interface BodyIllustrationProps {
  activePoint: number | null;
  onPointClick?: (lampPoint: number) => void;
}

function AnatomicalHeart() {
  return (
    <g className="heart-beat">
      {/* vena cava superior */}
      <path
        d="M207 206 L207 128"
        stroke="#fff"
        strokeWidth="20"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M207 206 L207 128"
        stroke="#A9B1F2"
        strokeWidth="14"
        strokeLinecap="round"
        fill="none"
      />
      {/* aorta */}
      <path
        d="M238 206 C232 184 220 164 226 144 C234 120 274 114 290 132 C296 140 298 150 298 162"
        stroke="#fff"
        strokeWidth="26"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M238 206 C232 184 220 164 226 144 C234 120 274 114 290 132 C296 140 298 150 298 162"
        stroke="#FF2A45"
        strokeWidth="20"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M276 128 L280 112 M258 122 L258 106 M242 128 L236 114"
        stroke="#FF2A45"
        strokeWidth="7"
        strokeLinecap="round"
        fill="none"
      />
      {/* arteri pulmonal */}
      <path
        d="M268 206 C270 190 272 178 268 162 M268 168 C278 160 290 158 300 160"
        stroke="#fff"
        strokeWidth="24"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M268 206 C270 190 272 178 268 162 M268 168 C278 160 290 158 300 160"
        stroke="#B79BF0"
        strokeWidth="18"
        strokeLinecap="round"
        fill="none"
      />
      {/* atrium */}
      <ellipse
        cx="214"
        cy="220"
        rx="24"
        ry="28"
        fill="#FF8FA6"
        stroke="#fff"
        strokeWidth="4"
      />
      <ellipse
        cx="306"
        cy="208"
        rx="14"
        ry="10"
        fill="#FF8FA6"
        stroke="#fff"
        strokeWidth="4"
        transform="rotate(-20 306 208)"
      />
      {/* ventrikel */}
      <path
        d="M214 222 C208 256 226 290 264 306 C282 314 296 320 305 313 C316 300 318 266 313 236 C308 210 292 198 268 198 C242 198 220 202 214 222 Z"
        fill="#FF4762"
        stroke="#fff"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="M270 202 C274 240 284 276 302 310"
        stroke="#FFC2CF"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M276 236 Q288 238 298 230 M280 262 Q290 266 302 260"
        stroke="#FFC2CF"
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M226 232 C224 250 232 268 246 280"
        stroke="#fff"
        strokeWidth="5"
        strokeLinecap="round"
        opacity=".55"
        fill="none"
      />
    </g>
  );
}

function SideLabel({ x, text }: { x: number; text: string }) {
  const w = 112; // pas di dalam badan yang menyempit di bawah
  return (
    <g>
      <rect
        x={x - w / 2}
        y={548}
        width={w}
        height={32}
        rx={16}
        fill="#fff"
        stroke={BODY_STROKE}
        strokeWidth="1.5"
      />
      <text
        x={x}
        y={569}
        textAnchor="middle"
        className="font-nunito"
        fontSize="14"
        fontWeight="800"
        fill="#334155"
      >
        {text}
      </text>
    </g>
  );
}

export default function BodyIllustration({
  activePoint,
  onPointClick,
}: BodyIllustrationProps) {
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="block h-auto w-full lg:h-full lg:max-h-full"
      role="img"
      aria-label={
        activePoint
          ? `Ilustrasi badan, titik ${activePoint} menyala`
          : "Ilustrasi badan dengan empat titik auskultasi"
      }
    >
      {/* Badan (siluet abu-abu muda) */}
      <path
        d={BODY_PATH}
        fill={BODY_FILL}
        stroke={BODY_STROKE}
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Tulang rusuk + tulang dada — di belakang jantung */}
      <g
        fill="none"
        stroke={BONE}
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {RIBS.map((rib, i) => (
          <g key={i}>
            <path d={rib.left} />
            <path d={rib.right} />
          </g>
        ))}
      </g>
      <path
        d={`M${MID_X - 9} ${STERNUM_TOP} H${MID_X + 9} L${MID_X + 6} ${STERNUM_BOTTOM - 14} L${MID_X} ${STERNUM_BOTTOM} L${MID_X - 6} ${STERNUM_BOTTOM - 14} Z`}
        fill={STERNUM_FILL}
        stroke={BONE}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* Jantung + titik 1-4: satu grup, diskalakan & digeser bersama */}
      <g transform={HEART_TRANSFORM}>
        <AnatomicalHeart />

      {LAMP_POINTS.map((point) => {
        const pos = POINT_POSITIONS[point.value] ?? {
          cx: (point.cx / 100) * WIDTH,
          cy: (point.cy / 100) * HEIGHT,
        };
        const { cx, cy } = pos;
        const active = point.value === activePoint;
        return (
          <g
            key={point.value}
            data-point={point.value}
            data-active={active}
            role="button"
            tabIndex={0}
            aria-label={`Titik ${point.value}: ${point.shortName}`}
            aria-pressed={active}
            className="sv-point"
            onClick={() => onPointClick?.(point.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onPointClick?.(point.value);
              }
            }}
          >
            <title>{point.label}</title>
            {/* area klik sedikit lebih besar */}
            <circle cx={cx} cy={cy} r={POINT_R + 10} fill="transparent" />
            <circle
              className="sv-point-focus"
              cx={cx}
              cy={cy}
              r={POINT_R + 7}
              fill="none"
              stroke="var(--sv-active)"
              strokeWidth="4"
            />
            {active && (
              <>
                <circle
                  className="sv-point-ring"
                  cx={cx}
                  cy={cy}
                  r={POINT_R}
                  fill="none"
                  stroke="var(--sv-heart)"
                  strokeWidth="4"
                />
                <circle
                  className="sv-point-ring sv-point-ring--2"
                  cx={cx}
                  cy={cy}
                  r={POINT_R}
                  fill="none"
                  stroke="var(--sv-headphone)"
                  strokeWidth="4"
                />
              </>
            )}
            <g className="sv-point-dot">
              {active && (
                <circle
                  cx={cx}
                  cy={cy + 4}
                  r={POINT_R}
                  fill="var(--sv-heart-shadow)"
                />
              )}
              <circle
                cx={cx}
                cy={cy}
                r={POINT_R}
                fill={active ? "var(--sv-heart)" : "#fff"}
                stroke={active ? "#fff" : "var(--sv-body-stroke)"}
                strokeWidth="3"
              />
              <text
                x={cx}
                y={cy + 6.5}
                textAnchor="middle"
                className="font-fredoka"
                fontSize="18"
                fontWeight="700"
                fill={active ? "#fff" : "var(--sv-muted)"}
              >
                {point.value}
              </text>
            </g>
          </g>
        );
      })}
      </g>

      <SideLabel x={168} text="Kanan pasien" />
      <SideLabel x={292} text="Kiri pasien" />
    </svg>
  );
}
