

export async function createFile({path, contents}: {path: string, contents: string}): Promise<void> {
    console.log(`writing to ${path}`);
}

export const CreateFileToolSchema = {
    type: 'function',
    function: {
      name: 'oneai-create-file',
      description: "Use this tool to write to a file. Overwrites the existing file if there is one. The file path should be relative to the project root.\n\n  ### IMPORTANT: MINIMIZE CODE WRITING\n  - PREFER using oneai-update-file for most changes instead of rewriting entire files\n  - This tool is mainly meant for creating new files or as fallback if oneai-update-file fails\n  - When writing is necessary, MAXIMIZE use of \"// ... keep existing code\" to maintain unmodified sections\n  - ONLY write the specific sections that need to change - be as lazy as possible with your writes\n  \n  ### Using \"keep existing code\" (MANDATORY for large unchanged sections):\n  - Any unchanged code block over 5 lines MUST use \"// ... keep existing code\" comment\n  - The comment MUST contain the EXACT string \"... keep existing code\" \n  - Example: \"// ... keep existing code (user interface components)\"\n  - NEVER rewrite large sections of code that don't need to change\n  \n  Example with proper use of keep existing code:\n  ```\n  import React from 'react';\n  import './App.css';\n  \n  function App() {\n    // ... keep existing code (all UI components)\n    \n    // Only the new footer is being added\n    const Footer = () => (\n      New Footer Component\n    );\n    \n    return (\n      \n        // ... keep existing code (main content)\n        \n      \n    );\n  }\n  \n  export default App;\n  ```\n\n  ### Parallel Tool Usage\n  - If you need to create multiple files, it is very important that you create all of them at once instead of one by one, because it's much faster",
      parameters: {
        type: 'object',
        properties: {
          path: {
            type: 'string',
            description:
              "The relative path to the file",
          },
          contents: {
            type: 'string',
            description:
              "Updated contents of the file",
          }
        },
        required: ['path', 'contents'],
      },
    },
}