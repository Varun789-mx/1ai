

export async function updateFile(path: string, diff: string): Promise<void> {
    console.log(`writing to ${path}`);
    console.log(`diff: ${diff}`);
}

export const UpdateFileToolSchema = {
    type: 'function',
    function: {
        name: 'oneai-update-file',
        description: "Use this tool to update a file. The file path should be relative to the project root. Should return the git diff of the changes. The diff will be applied directly to the file.",
        parameters: {
            type: 'object',
            properties: {
                path: {
                    type: 'string',
                    description: "The relative path to the file to update",
                },
                diff: {
                    type: 'string',
                    description: "The git diff of the changes to apply to the file",
                },
            }
        },
    },
}