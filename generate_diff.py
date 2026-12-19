import subprocess
import os
import sys

os.chdir('C:/Dados/Marketi9/Projetos/EditoraLus/Editora-Lus')

# First, check if the worktree exists and what's in it
result = subprocess.run(['git', 'status'], capture_output=True, text=True, cwd='C:/Dados/Marketi9/Projetos/EditoraLus/Editora-Lus/worktrees/story-5-1-e05')
print("Worktree status:")
print(result.stdout)
print(result.stderr)

# Get the diff
result = subprocess.run(['git', 'diff', 'b66d200', '--', 'worktrees/story-5-1-e05'], capture_output=True, text=True, cwd='C:/Dados/Marketi9/Projetos/EditoraLus/Editora-Lus')
print("\nDiff length:", len(result.stdout))
print("stderr:", result.stderr[:500] if result.stderr else 'none')
print("returncode:", result.returncode)

# Save to file
with open('C:/temp/story-5-1-e05.diff', 'w', encoding='utf-8') as f:
    f.write(result.stdout)

# Also get a summary
result2 = subprocess.run(['git', 'diff', '--stat', 'b66d200', '--', 'worktrees/story-5-1-e05'], capture_output=True, text=True, cwd='C:/Dados/Marketi9/Projetos/EditoraLus/Editora-Lus')
print("\nStat:")
print(result2.stdout)
print(result2.stderr)

# Also check what files exist in the worktree that don't exist in main
result3 = subprocess.run(['git', 'ls-files', 'worktrees/story-5-1-e05'], capture_output=True, text=True, cwd='C:/Dados/Marketi9/Projetos/EditoraLus/Editora-Lus')
print("\nFiles tracked in worktree:")
print(result3.stdout[:2000] if result3.stdout else 'none')
print(result3.stderr)

# Check untracked files
result4 = subprocess.run(['git', 'status', '--porcelain', 'worktrees/story-5-1-e05'], capture_output=True, text=True, cwd='C:/Dados/Marketi9/Projetos/EditoraLus/Editora-Lus')
print("\nUntracked/changed files:")
print(result4.stdout[:3000] if result4.stdout else 'none')
print(result4.stderr)