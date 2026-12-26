import { handleNpcApi } from '../../src/api/npcs';

export const config = {
    path: ['/api/v1/options', '/api/v1/npcs', '/api/v1/npcs/reroll'],
    preferStatic: false
};

export default function handler(request: Request): Promise<Response> {
    return handleNpcApi(request, [
        process.env.NPCINATOR_ASPALEX_TOKEN,
        process.env.NPCINATOR_FACTOTOME_TOKEN
    ]);
}
