import React from 'react';
import { MATERIAL_MAP } from '../data/catalog';
import type { CatalogItem } from '../types/studio';

interface Props {
  item: CatalogItem;
  className?: string;
}

export const CatalogItemIllustration: React.FC<Props> = ({ item, className = '' }) => {
  const mat = MATERIAL_MAP.get(item.defaultMaterialId);
  const fill = mat?.color || '#D5CBB9';
  const stroke = '#2C2A26';

  return (
    <div
      className={`w-full h-full flex items-center justify-center bg-[#EFECE5] select-none ${className}`}
      aria-label={item.name}
    >
      <svg
        viewBox="0 0 160 110"
        className="w-4/5 h-4/5"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {renderShape(item.modelType, fill, stroke)}
      </svg>
    </div>
  );
};

function renderShape(modelType: CatalogItem['modelType'], fill: string, stroke: string) {
  switch (modelType) {
    case 'sofa_boucle':
      return (
        <g stroke={stroke} strokeWidth="1.6" strokeLinejoin="round">
          <rect x="20" y="34" width="120" height="32" rx="4" fill={fill} />
          <rect x="16" y="44" width="14" height="34" rx="3" fill={fill} />
          <rect x="130" y="44" width="14" height="34" rx="3" fill={fill} />
          <rect x="30" y="54" width="33" height="16" rx="2" fill={fill} />
          <rect x="64" y="54" width="33" height="16" rx="2" fill={fill} />
          <rect x="98" y="54" width="32" height="16" rx="2" fill={fill} />
          <rect x="20" y="70" width="120" height="10" rx="1" fill={fill} />
          <line x1="28" y1="80" x2="26" y2="90" />
          <line x1="132" y1="80" x2="134" y2="90" />
        </g>
      );

    case 'lounge_chair':
      return (
        <g stroke={stroke} strokeWidth="1.6" strokeLinejoin="round">
          <path d="M48 34 C48 24, 112 24, 112 34 L116 64 L44 64 Z" fill={fill} />
          <rect x="44" y="58" width="72" height="16" rx="4" fill={fill} />
          <line x1="54" y1="74" x2="48" y2="90" />
          <line x1="106" y1="74" x2="112" y2="90" />
        </g>
      );

    case 'dining_chair':
      return (
        <g stroke={stroke} strokeWidth="1.6" strokeLinejoin="round">
          <rect x="56" y="24" width="48" height="12" rx="2" fill={fill} />
          <line x1="60" y1="36" x2="60" y2="62" />
          <line x1="100" y1="36" x2="100" y2="62" />
          <rect x="54" y="58" width="52" height="7" rx="2" fill={fill} />
          <line x1="58" y1="65" x2="54" y2="92" />
          <line x1="102" y1="65" x2="106" y2="92" />
        </g>
      );

    case 'coffee_table_travertine':
      return (
        <g stroke={stroke} strokeWidth="1.6" strokeLinejoin="round">
          <rect x="24" y="48" width="112" height="12" rx="2" fill={fill} />
          <rect x="48" y="60" width="64" height="24" rx="1" fill={fill} />
          <rect x="42" y="42" width="22" height="6" fill="#FAF9F6" />
          <path d="M98 48 C98 40, 114 40, 114 48 Z" fill="#D4CFC5" />
        </g>
      );

    case 'dining_table_oak':
      return (
        <g stroke={stroke} strokeWidth="1.6" strokeLinejoin="round">
          <rect x="20" y="40" width="120" height="9" rx="1.5" fill={fill} />
          <rect x="30" y="49" width="100" height="7" fill={fill} />
          <line x1="34" y1="56" x2="30" y2="90" />
          <line x1="126" y1="56" x2="130" y2="90" />
          <line x1="48" y1="56" x2="46" y2="86" />
          <line x1="112" y1="56" x2="114" y2="86" />
        </g>
      );

    case 'platform_bed':
      return (
        <g stroke={stroke} strokeWidth="1.6" strokeLinejoin="round">
          <rect x="28" y="24" width="104" height="42" rx="3" fill={fill} />
          <rect x="38" y="42" width="40" height="14" rx="2" fill="#FAF9F6" />
          <rect x="82" y="42" width="40" height="14" rx="2" fill="#FAF9F6" />
          <rect x="24" y="58" width="112" height="22" rx="2" fill={fill} />
          <rect x="20" y="76" width="120" height="12" rx="1" fill={fill} />
        </g>
      );

    case 'nightstand_walnut':
      return (
        <g stroke={stroke} strokeWidth="1.6" strokeLinejoin="round">
          <rect x="48" y="34" width="64" height="44" rx="2" fill={fill} />
          <rect x="53" y="40" width="54" height="14" fill={fill} />
          <rect x="53" y="58" width="54" height="14" fill={fill} />
          <line x1="72" y1="47" x2="88" y2="47" stroke="#C8A86B" strokeWidth="2" />
          <line x1="72" y1="65" x2="88" y2="65" stroke="#C8A86B" strokeWidth="2" />
          <line x1="54" y1="78" x2="52" y2="90" />
          <line x1="106" y1="78" x2="108" y2="90" />
        </g>
      );

    case 'wardrobe_oak':
      return (
        <g stroke={stroke} strokeWidth="1.6" strokeLinejoin="round">
          <rect x="34" y="16" width="92" height="76" rx="2" fill={fill} />
          <line x1="65" y1="16" x2="65" y2="92" />
          <line x1="95" y1="16" x2="95" y2="92" />
          <line x1="60" y1="46" x2="60" y2="62" stroke="#C8A86B" strokeWidth="2" />
          <line x1="90" y1="46" x2="90" y2="62" stroke="#C8A86B" strokeWidth="2" />
          <line x1="120" y1="46" x2="120" y2="62" stroke="#C8A86B" strokeWidth="2" />
        </g>
      );

    case 'kitchen_island':
      return (
        <g stroke={stroke} strokeWidth="1.6" strokeLinejoin="round">
          <rect x="22" y="38" width="116" height="50" rx="2" fill={fill} />
          <rect x="28" y="45" width="104" height="43" fill="#C9A97E" opacity="0.55" />
          <path d="M52 38 L52 24 C52 20, 62 20, 62 27" stroke="#C8A86B" strokeWidth="2" />
        </g>
      );

    case 'kitchen_cabinet':
      return (
        <g stroke={stroke} strokeWidth="1.6" strokeLinejoin="round">
          <rect x="18" y="54" width="88" height="36" fill={fill} />
          <rect x="18" y="18" width="88" height="24" fill={fill} />
          <rect x="106" y="18" width="36" height="72" fill="#C9A97E" />
          <line x1="47" y1="54" x2="47" y2="90" />
          <line x1="76" y1="54" x2="76" y2="90" />
        </g>
      );

    case 'bar_stool':
      return (
        <g stroke={stroke} strokeWidth="1.6" strokeLinejoin="round">
          <rect x="60" y="26" width="40" height="14" rx="3" fill={fill} />
          <rect x="58" y="46" width="44" height="7" rx="2" fill={fill} />
          <line x1="63" y1="53" x2="57" y2="92" />
          <line x1="97" y1="53" x2="103" y2="92" />
          <line x1="59" y1="74" x2="101" y2="74" />
        </g>
      );

    case 'office_desk':
      return (
        <g stroke={stroke} strokeWidth="1.6" strokeLinejoin="round">
          <rect x="24" y="44" width="112" height="7" rx="1" fill={fill} />
          <rect x="96" y="51" width="34" height="36" fill={fill} />
          <line x1="34" y1="51" x2="34" y2="88" />
          <rect x="60" y="30" width="26" height="14" rx="1" fill="#2A2A28" />
        </g>
      );

    case 'office_chair':
      return (
        <g stroke={stroke} strokeWidth="1.6" strokeLinejoin="round">
          <rect x="58" y="22" width="44" height="34" rx="4" fill={fill} />
          <rect x="54" y="56" width="52" height="9" rx="3" fill={fill} />
          <line x1="80" y1="65" x2="80" y2="84" />
          <line x1="56" y1="88" x2="104" y2="88" />
        </g>
      );

    case 'bookshelf_oak':
      return (
        <g stroke={stroke} strokeWidth="1.6" strokeLinejoin="round">
          <rect x="42" y="16" width="76" height="76" fill={fill} fillOpacity="0.3" />
          <line x1="42" y1="35" x2="118" y2="35" />
          <line x1="42" y1="54" x2="118" y2="54" />
          <line x1="42" y1="73" x2="118" y2="73" />
          <rect x="50" y="38" width="6" height="16" fill="#526356" />
          <rect x="58" y="40" width="6" height="14" fill="#8B6F56" />
          <rect x="86" y="57" width="10" height="16" fill="#D4CFC5" />
        </g>
      );

    case 'pendant_lamp':
      return (
        <g stroke={stroke} strokeWidth="1.6" strokeLinejoin="round">
          <line x1="80" y1="12" x2="80" y2="42" />
          <path d="M54 74 L64 44 C66 40, 94 40, 96 44 L106 74 Z" fill="#F5EFE4" />
          <ellipse cx="80" cy="74" rx="26" ry="5" fill={fill} />
        </g>
      );

    case 'floor_lamp':
      return (
        <g stroke={stroke} strokeWidth="1.6" strokeLinejoin="round">
          <path d="M62 42 L70 20 L90 20 L98 42 Z" fill="#F6F1E7" />
          <line x1="80" y1="42" x2="80" y2="88" stroke={fill} strokeWidth="2.5" />
          <ellipse cx="80" cy="90" rx="18" ry="4" fill="#DDD3C2" />
        </g>
      );

    case 'desk_lamp':
      return (
        <g stroke={stroke} strokeWidth="1.6" strokeLinejoin="round">
          <ellipse cx="70" cy="86" rx="16" ry="4" fill={fill} />
          <polyline points="70,84 62,54 88,36" fill="none" strokeWidth="2" />
          <path d="M82 32 L102 42 L94 52 L78 40 Z" fill={fill} />
        </g>
      );

    case 'wall_sconce':
      return (
        <g stroke={stroke} strokeWidth="1.6" strokeLinejoin="round">
          <circle cx="46" cy="54" r="9" fill={fill} />
          <line x1="55" y1="54" x2="96" y2="46" strokeWidth="2" />
          <path d="M84 46 L112 46 L104 34 L92 34 Z" fill={fill} />
        </g>
      );

    case 'olive_plant':
      return (
        <g stroke={stroke} strokeWidth="1.6" strokeLinejoin="round">
          <path d="M64 66 L96 66 L91 92 L69 92 Z" fill={fill} />
          <line x1="80" y1="66" x2="80" y2="38" stroke="#6E5A47" strokeWidth="2.5" />
          <circle cx="80" cy="34" r="14" fill="#6F8268" />
          <circle cx="67" cy="40" r="10" fill="#5F7159" />
          <circle cx="93" cy="42" r="10" fill="#5F7159" />
        </g>
      );

    case 'wool_rug':
      return (
        <g stroke={stroke} strokeWidth="1.6" strokeLinejoin="round">
          <polygon points="36,34 124,34 138,80 22,80" fill={fill} />
          <polygon points="44,41 116,41 126,73 34,73" fill="none" strokeDasharray="3 3" />
        </g>
      );

    case 'wall_art':
      return (
        <g stroke={stroke} strokeWidth="1.6" strokeLinejoin="round">
          <rect x="48" y="18" width="64" height="76" fill={fill} />
          <rect x="54" y="24" width="52" height="64" fill="#EFEAE0" />
          <rect x="60" y="34" width="22" height="30" fill="#D7CFC1" />
          <circle cx="90" cy="66" r="10" fill="#2F302D" />
        </g>
      );

    case 'ceramic_plinth':
      return (
        <g stroke={stroke} strokeWidth="1.6" strokeLinejoin="round">
          <rect x="58" y="48" width="44" height="44" fill={fill} />
          <path d="M72 48 C64 40, 68 28, 75 24 L85 24 C92 28, 96 40, 88 48 Z" fill="#DDD5C7" />
        </g>
      );
  }
}
