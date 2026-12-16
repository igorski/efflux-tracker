import { describe, vi, it, expect, beforeEach, afterEach } from "vitest";
import Config from "@/config";
import ClearPattern from "@/model/actions/pattern-clear";
import EventFactory from "@/model/factories/event-factory";
import PatternFactory from "@/model/factories/pattern-factory";
import SongFactory from "@/model/factories/song-factory";
import type { EffluxPattern } from "@/model/types/pattern";
import type { EffluxSong } from "@/model/types/song";
import { clone } from "@/utils/object-util";
import { createMockStore } from "../../mocks";

describe( "Pattern clear action", () => {
    const store = createMockStore();
    let song: EffluxSong;
    let activePatternIndex: number;
    let orgPattern: EffluxPattern;
    
    beforeEach(() => {
        song = SongFactory.create();
        store.state.song.activeSong = song;
        song.patterns = [
            PatternFactory.create( 8 ),
            PatternFactory.create( 8 ),
        ];        
        song.order = [ 0 ];
 
        activePatternIndex = 1;
        orgPattern = song.patterns[ activePatternIndex ];

        for ( let c = 0; c < Config.INSTRUMENT_AMOUNT; ++c ) {
            for ( let i = 0; i < 3; ++i ) {
                song.patterns[ activePatternIndex ].channels[ c ][ i ] = EventFactory.create( 0, "C", 3 );
            }
        }

        store.getters.activePatternIndex = activePatternIndex;
        store.getters.amountOfSteps = song.patterns[ activePatternIndex ].steps;
    });

    afterEach(() => {
        vi.resetAllMocks();
    });

    it( "should be able to clear all contents of the currently active pattern by replacing it with a new empty pattern of the same size", () => {
        const commitSpy = vi.spyOn( store, "commit" );
        const expectedPattern = PatternFactory.create( store.getters.amountOfSteps );

        ClearPattern( store );

        expect( commitSpy ).toHaveBeenCalledWith( "replacePattern", {
            patternIndex: activePatternIndex,
            pattern: expectedPattern,
        });
    });

    it( "should be able to clear only the contents of a specific channel within the currently active pattern by replacing it with a new empty pattern of the same size", () => {
        const commitSpy = vi.spyOn( store, "commit" );
        const channelIndex = 1;

        const expectedPattern = clone( song.patterns[ activePatternIndex ]);
        expectedPattern.channels[ channelIndex ] = new Array( expectedPattern.steps ).fill( 0 );

        ClearPattern( store, channelIndex );

        expect( commitSpy ).toHaveBeenCalledWith( "replacePattern", {
            patternIndex: activePatternIndex,
            pattern: expectedPattern,
        });
    });

    it( "should be able to clear only the contents of a specific channel for a specific pattern by replacing it with a new empty pattern of the same size", () => {
        const commitSpy = vi.spyOn( store, "commit" );
        const channelIndex = 1;
        const patternIndex = 0;

        const expectedPattern = clone( song.patterns[ patternIndex ]);
        expectedPattern.channels[ channelIndex ] = new Array( expectedPattern.steps ).fill( 0 );

        ClearPattern( store, channelIndex, patternIndex );

        expect( commitSpy ).toHaveBeenCalledWith( "replacePattern", {
            patternIndex,
            pattern: expectedPattern,
        });
    });

    it( "should invalidate the sequencer channel cache", () => {
        const commitSpy = vi.spyOn( store, "commit" );

        ClearPattern( store );

        expect( commitSpy ).toHaveBeenCalledWith( "invalidateChannelCache", { song });
    });

    it( "should be able to revert to the previous pattern and its full contents on undo", () => {
        const commitSpy = vi.spyOn( store, "commit" );

        const { undo } = ClearPattern( store );

        vi.clearAllMocks();

        undo();

        expect( commitSpy ).toHaveBeenCalledWith( "replacePattern", {
            patternIndex: activePatternIndex,
            pattern: orgPattern,
        });
    });
});