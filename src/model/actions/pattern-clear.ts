/**
 * The MIT License (MIT)
 *
 * Igor Zinken 2016-2026 - https://www.igorski.nl
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy of
 * this software and associated documentation files (the "Software"), to deal in
 * the Software without restriction, including without limitation the rights to
 * use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of
 * the Software, and to permit persons to whom the Software is furnished to do so,
 * subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS
 * FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
 * COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER
 * IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN
 * CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 */
import { type Store } from "vuex";
import { type IUndoRedoState } from "@/model/factories/history-state-factory";
import PatternFactory from "@/model/factories/pattern-factory";
import { type EffluxPattern } from "@/model/types/pattern";
import type { EffluxState } from "@/store";
import { clonePattern } from "@/utils/pattern-util";

/**
 * Clears the contents of the currently active pattern
 * When an optional channelIndex is provided, only that channels contents are cleared.
 */
export default function( store: Store<EffluxState>, channelIndex?: number, activePatternIndex?: number ): IUndoRedoState {
    const song          = store.state.song.activeSong;
    const patternIndex  = activePatternIndex ?? store.getters.activePatternIndex;
    const amountOfSteps = store.getters.amountOfSteps;

    const { commit } = store;
    const existingPattern = clonePattern( song, patternIndex );

    let newPattern: EffluxPattern; 
    if ( typeof channelIndex === "number" ) {
        newPattern = clonePattern( song, patternIndex );
        newPattern.channels[ channelIndex ] = new Array( existingPattern.steps ).fill( 0 );
    } else {
        newPattern = PatternFactory.create( amountOfSteps );
    }
    
    function act(): void {
        commit( "replacePattern", { patternIndex, pattern: newPattern });
        commit( "invalidateChannelCache", { song });
    }
    act(); // perform action

    return {
        undo(): void {
            commit( "replacePattern", { patternIndex, pattern: existingPattern });
            commit( "invalidateChannelCache", { song });
        },
        redo: act
    };
}