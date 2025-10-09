

export async function deleteFile(path: string): Promise<void> {
    console.log(`deleting file ${path}`);
}

export const DeleteFileToolSchema = {
    type: 'function',
    function: {
      name: 'oneai-delete-file',
      description: "Use this tool to delete a file. The file path should be relative to the project root.",
      parameters: {
        type: 'object',
        properties: {
          path: {
            type: 'string',
            description:
              "The relative path to the file to delete",
          },
          }
        },
        required: ['path'],
    },
}