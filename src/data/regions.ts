import type { BrainRegionDef, RegionId } from './types';

export const BRAIN_REGIONS: Record<RegionId, BrainRegionDef> = {
  'right-tpj-van': {
    id: 'right-tpj-van',
    name: 'Right Temporoparietal Junction & Inferior Parietal (VAN)',
    shortLabel: 'Right TPJ / VAN',
    meshNames: [
      'Supramarginal gyrus.r',
      'Angular gyrus.r',
      'Superior temporal gyrus (Lateral part).r',
    ],
    fidelityNote:
      'Represented by right supramarginal, angular, and lateral superior temporal gyri in the Z-Anatomy cortical segmentation.',
    isDeep: false,
    recommendedCamera: 'lateral-right',
    role: 'Ventral attention network (VAN) hub for stimulus-driven reorienting and salience detection.',
    dysfunction:
      'Right-hemisphere damage disrupts reorienting to contralesional (left) stimuli, producing hemispatial neglect.',
    linkedConditions: ['hemispatial-neglect'],
    connectedRegions: ['right-dan'],
  },
  'right-dan': {
    id: 'right-dan',
    name: 'Right Dorsal Attention Network (IPS / FEF / SLF)',
    shortLabel: 'Right DAN',
    meshNames: [
      'Superior parietal lobule.r',
      'Middle frontal gyrus.r',
      'Superior longitudinal fasciculus II.r',
      'Superior longitudinal fasciculus III.r',
    ],
    fidelityNote:
      'Mapped to right superior parietal lobule, middle frontal gyrus (FEF region), and SLF II/III white-matter tracts.',
    isDeep: false,
    recommendedCamera: 'lateral-right',
    role: 'Goal-directed spatial attention and top-down visual scanning across left and right hemispaces.',
    dysfunction:
      'Interhemispheric imbalance with left-hemisphere over-orienting biases attention rightward and causes left-sided omission.',
    linkedConditions: ['hemispatial-neglect', 'inattentional-blindness'],
    connectedRegions: ['right-tpj-van'],
  },
  'primary-visual-v1': {
    id: 'primary-visual-v1',
    name: 'Primary Visual Cortex (V1 / Calcarine)',
    shortLabel: 'V1 (Calcarine)',
    meshNames: [
      'Calcarine sulcus.l',
      'Calcarine sulcus.r',
      'Cuneus.l',
      'Cuneus.r',
      'Lingual gyrus.l',
      'Lingual gyrus.r',
    ],
    fidelityNote:
      'Calcarine sulcus, cuneus, and lingual gyrus mark striate and early pericalcarine cortex.',
    isDeep: false,
    recommendedCamera: 'posterior-occipital',
    role: 'Conscious visual feature processing and retinotopic cortical representation.',
    dysfunction:
      'V1 damage causes contralateral homonymous hemianopia (no conscious sight), yet subcortical LGN-to-hMT+ input may persist.',
    linkedConditions: ['blindsight', 'homonymous-hemianopia'],
    connectedRegions: ['lgn-thalamus', 'extrastriate-hmt'],
  },
  'lgn-thalamus': {
    id: 'lgn-thalamus',
    name: 'Lateral Geniculate Nucleus (LGN) & Optic Tract',
    shortLabel: 'LGN (Thalamus)',
    meshNames: [
      'Lateral geniculate body.l',
      'Lateral geniculate body.r',
      'Optic tract.l',
      'Optic tract.r',
    ],
    fidelityNote:
      'Deep thalamic relay; cutaway reveals the segmented lateral geniculate body and optic tract.',
    isDeep: true,
    recommendedCamera: 'medial-sagittal',
    role: 'Primary thalamic relay from retina to V1 and direct extrastriate projections to hMT+.',
    dysfunction:
      'When V1 is lesioned, an intact LGN-to-hMT+ pathway mediates residual unconscious motion/forced-choice vision (blindsight).',
    linkedConditions: ['blindsight'],
    connectedRegions: ['extrastriate-hmt', 'primary-visual-v1'],
  },
  'extrastriate-hmt': {
    id: 'extrastriate-hmt',
    name: 'Extrastriate Motion Area (hMT+ / V5)',
    shortLabel: 'hMT+ (Extrastriate)',
    meshNames: [
      'Lateral occipital gyrus (Middle occipital gyrus*).l',
      'Lateral occipital gyrus (Middle occipital gyrus*).r',
      'Middle temporal gyrus.l',
      'Middle temporal gyrus.r',
    ],
    fidelityNote:
      'hMT+ is not separately segmented in Z-Anatomy; highlighted via adjacent lateral occipital and middle temporal gyri.',
    isDeep: false,
    recommendedCamera: 'lateral-left',
    role: 'Extrastriate motion and spatial-target processing receiving direct LGN input.',
    dysfunction:
      'Spared activation via intact LGN-to-hMT+ tract supports above-chance forced-choice performance without awareness.',
    linkedConditions: ['blindsight'],
    connectedRegions: ['lgn-thalamus'],
  },
  'corpus-callosum': {
    id: 'corpus-callosum',
    name: 'Corpus Callosum',
    shortLabel: 'Corpus Callosum',
    meshNames: ['Corpus callosum'],
    fidelityNote:
      'Single median commissural mesh in Z-Anatomy; anterior/body callosal fibres mediate interhemispheric bimanual coordination.',
    isDeep: true,
    recommendedCamera: 'medial-sagittal',
    role: 'Coordinates bimanual motor plans and inhibits conflicting movements between hemispheres.',
    dysfunction:
      'Callosal lesion produces the callosal variant of alien hand syndrome: intermanual conflict where one hand opposes the other.',
    linkedConditions: ['alien-hand-callosal'],
    connectedRegions: ['medial-frontal-sma'],
  },
  'medial-frontal-sma': {
    id: 'medial-frontal-sma',
    name: 'Medial Frontal Cortex & Supplementary Motor Area (SMA)',
    shortLabel: 'Medial Frontal / SMA',
    meshNames: [
      'Superior frontal gyrus.l',
      'Superior frontal gyrus.r',
      'Cingulate gyrus and sulcus (Middle anterior part).l',
      'Cingulate gyrus and sulcus (Middle anterior part).r',
      'Paracentral gyrus and sulcus*.l',
      'Paracentral gyrus and sulcus*.r',
    ],
    fidelityNote:
      'SMA is approximated by medial superior frontal gyrus, middle-anterior cingulate, and paracentral cortex.',
    isDeep: true,
    recommendedCamera: 'medial-sagittal',
    role: 'Initiates internally generated movement and suppresses reflexive environmental grasping.',
    dysfunction:
      'Frontal alien hand variant causes involuntary grasping, groping, and compulsive manipulation of nearby objects.',
    linkedConditions: ['alien-hand-frontal'],
    connectedRegions: ['corpus-callosum'],
  },
  'posterior-parietal': {
    id: 'posterior-parietal',
    name: 'Posterior Parietal & Somatosensory Cortex',
    shortLabel: 'Posterior Parietal',
    meshNames: [
      'Superior parietal lobule.l',
      'Postcentral gyrus.l',
      'Supramarginal gyrus.l',
      'Angular gyrus.l',
    ],
    fidelityNote:
      'Left posterior parietal and postcentral gyri shown; posterior alien hand syndrome can follow either hemisphere lesion.',
    isDeep: false,
    recommendedCamera: 'lateral-left',
    role: 'Integrates proprioception, body schema, and sense of limb ownership.',
    dysfunction:
      'Posterior alien hand variant manifests as involuntary limb levitation, sensory ataxia, and altered limb ownership.',
    linkedConditions: ['alien-hand-posterior'],
    connectedRegions: ['medial-frontal-sma'],
  },
};

export const REGION_LIST = Object.values(BRAIN_REGIONS);
