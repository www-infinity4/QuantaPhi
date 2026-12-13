# Bubbles and QuantaPhi builder

This package builds the Avatar and Complete Me browser modules and a standalone Termux command. It checks the Bubbles composer, worker entry points and Continuity client. The browser modules expect the existing QuantaPhi host page, artwork and authenticated adapters.

## On Android

Download the bubbles-builder artifact from a successful Bubbles builder run and extract it. In that folder, run the following with Node 24.

    sha256sum -c SHA256SUMS
    node brief.mjs "Finish the radio player"

Copy the resulting command into Bubbles. Review the goal, repository, existing issue, both jobs and acceptance criteria before starting the project. The CLI prints a brief only. No credentials or network connection are required to prepare it.

## Build from source

From the QuantaPhi checkout with Node 24 and Bash, run

    tools=$(mktemp -d)
    npm install --prefix "$tools" --no-audit --no-fund --ignore-scripts esbuild@0.25.12 prettier@3.6.2
    bash scripts/bubbles-builder/build.sh "$tools/node_modules/.bin" "$tools/package"

The build formats only packaged copies. The source revision identifies the checked-out Git commit. Local uncommitted changes are not represented by that ID. CI starts from a fresh checkout. Tests use synthetic data. A successful build does not establish deployment or signed runner acceptance.
