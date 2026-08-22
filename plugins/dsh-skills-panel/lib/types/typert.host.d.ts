/**
 * Host-face Typert manifest for the dsh-skills-panel `skillsMcpPanel` service,
 * registered by typert-loader via this package's `./typert` export. Hand-written
 * in the same shape @deepseek-ai/dsh-typert-generator emits; every strict codec
 * is backed by a zod v4 schema (validated by typert-loader at registration).
 */
import { z } from 'zod';
export declare const TYPERT: {
    package: string;
    face: string;
    schemas: never[];
    invocations: {
        id: string;
        service: string;
        namespace: string;
        method: string;
        invocation: {
            kind: string;
        };
        parameters: ({
            name: string;
            wire: string;
            source: string;
            codec: {
                mode: string;
                typeSymbol: string;
                schema: z.ZodString;
            };
        } | {
            name: string;
            wire: string;
            source: string;
            codec: {
                mode: string;
                typeSymbol: string;
                schema: z.ZodBoolean;
            };
        })[];
        result: {
            mode: string;
            typeSymbol: string;
            schema: z.ZodObject<{
                ok: z.ZodBoolean;
                message: z.ZodString;
                skills: z.ZodArray<z.ZodObject<{
                    name: z.ZodString;
                    description: z.ZodString;
                    whenToUse: z.ZodString;
                    source: z.ZodString;
                    provider: z.ZodString;
                    modelInvocable: z.ZodBoolean;
                    userInvocable: z.ZodBoolean;
                    disabled: z.ZodBoolean;
                }, z.core.$strip>>;
                mcpServers: z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    pluginName: z.ZodString;
                    serverName: z.ZodString;
                    transport: z.ZodString;
                    url: z.ZodString;
                    command: z.ZodString;
                    disabled: z.ZodBoolean;
                    managed: z.ZodBoolean;
                }, z.core.$strip>>;
                patchPath: z.ZodString;
                writeback: z.ZodObject<{
                    enabled: z.ZodBoolean;
                    lastAction: z.ZodString;
                    lastSummary: z.ZodString;
                    lastAt: z.ZodString;
                    runs: z.ZodNumber;
                    failures: z.ZodNumber;
                }, z.core.$strip>;
            }, z.core.$strip>;
        };
    }[];
    model: {
        services: {
            description: string;
            summary: string;
            tags: never[];
            jsDoc: string;
            key: string;
            exportName: string;
            members: {
                kind: string;
                name: string;
                signature: string;
                summary: string;
                jsDoc: string;
            }[];
            types: never[];
        }[];
        events: never[];
        objects: never[];
    };
};
export default TYPERT;
