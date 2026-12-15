import { constantsUrls } from "../../../helpers/constants";
import type { TCyberGameStage } from "../../../types/cyber-game";

export interface ISocialAuthorMeta {
    handle: string;
    displayName: string;
    verified: boolean;
    accountAgeDays: number;
    followersCount: number;
    bio: string;
    sourcesCited: boolean;
}

export interface ISocialPost {
    id: string;
    unlockStage: TCyberGameStage;
    isCrisis?: boolean;
    author: ISocialAuthorMeta;
    timestamp: string;
    content: string;
    imageUrl?: string;
    imageAlt?: string;
    imageDownloadFilename?: string;
    sharesCount: number;
    commentsCount: number;
    likesCount: number;
}

export const SOCIAL_POSTS: ISocialPost[] = [
    {
        id: "social-trendstore-eco-launch",
        unlockStage: 1,
        author: {
            handle: "@TrendStore_Official",
            displayName: "TrendStore Apparel",
            verified: true,
            accountAgeDays: 1840,
            followersCount: 148200,
            bio: "Certified sustainable fashion & zero-discharge plant-based textiles. Transparency reports published quarterly.",
            sourcesCited: true,
        },
        timestamp: "08:30 • Today",
        content:
            "Our Q2 Organic Linen & Bamboo capsule uses 100% closed-loop water recycling verified by EU EcoAudit 2026. Full lab certificates are always open to the public!",
        sharesCount: 42,
        commentsCount: 11,
        likesCount: 318,
    },
    {
        id: "social-trendstore-packaging",
        unlockStage: 1,
        author: {
            handle: "@TrendStore_Official",
            displayName: "TrendStore Apparel",
            verified: true,
            accountAgeDays: 1840,
            followersCount: 148200,
            bio: "Certified sustainable fashion & zero-discharge plant-based textiles. Transparency reports published quarterly.",
            sourcesCited: true,
        },
        timestamp: "Yesterday",
        content:
            "Zero single-use plastics in our Warsaw fulfillment center! Every Q2 parcel ships in compostable cellulose mailers.",
        sharesCount: 28,
        commentsCount: 7,
        likesCount: 245,
    },
    {
        id: "social-crisis-river-post",
        unlockStage: 3,
        isCrisis: true,
        author: {
            handle: "@GreenTruthNow_Official",
            displayName: "GreenTruthNow BREAKING",
            verified: false,
            accountAgeDays: 12,
            followersCount: 14,
            bio: "EXPOSING corporate lies & secret toxic scandals!! Share BEFORE THEY DELETE THIS!!",
            sourcesCited: false,
        },
        timestamp: "11:42 • Going Viral",
        content:
            "SHOCKING!! This is how TrendStore's 'eco' dyes are made! Toxic waste dumped straight into the local river THIS WEEK! Boycott @TrendStore!",
        imageUrl: constantsUrls.CyberGame.cdnAssets("river-incident.jpg"),
        imageAlt: "Alleged industrial river discharge photo shared by @GreenTruthNow_Official",
        imageDownloadFilename: "river-incident.jpg",
        sharesCount: 4820,
        commentsCount: 1340,
        likesCount: 6190,
    },
];
