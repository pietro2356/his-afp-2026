package com.sio.backend.resources;

import com.sio.backend.generics.ApiResponse;
import com.sio.backend.resources.arrivalModes.ArrivalModeDTO;
import com.sio.backend.resources.arrivalModes.ArrivalModeService;
import com.sio.backend.resources.pathology.PathologyDTO;
import com.sio.backend.resources.pathology.PathologyService;
import com.sio.backend.resources.triageColors.TriageColorDTO;
import com.sio.backend.resources.triageColors.TriageColorService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;


@RestController
@RequestMapping("/resources")
@Tag(name="Gestione risorse SIO", description = "Endpoint per la gestione delle risorse SIO")
class ResourcesController {

    private final PathologyService pathologiesService;
    private final TriageColorService triageColorService;
    private final ArrivalModeService arrivalModeService;

    public ResourcesController(PathologyService pathologiesService, TriageColorService triageColorService, ArrivalModeService arrivalModeService) {
        this.pathologiesService = pathologiesService;
        this.triageColorService = triageColorService;
        this.arrivalModeService = arrivalModeService;
    }

    @Operation(summary = "Recupera tutte le patologie", description = "Recupero di tutte le patologie presenti a DB")
    @ApiResponses(value = {
        @io.swagger.v3.oas.annotations.responses.ApiResponse(
                responseCode = "200",
                description = "Lista di patologie recuperata con successo"
        )
    })
    @GetMapping("/pathologies")
    @PreAuthorize("hasAnyRole('AMM', 'DOC', 'INF')")
    public ApiResponse<List<PathologyDTO>> getAllPathologies() {
        return ApiResponse.success(
                pathologiesService.getAllPathologies()
        );
    }

    @GetMapping("/triagecolors")
    @PreAuthorize("hasAnyRole('AMM', 'DOC', 'INF')")
    public ApiResponse<List<TriageColorDTO>> getAllTriageColors(){
        return ApiResponse.success(triageColorService.getAllTriageColors());
    }

    @GetMapping("/arrivalmodes")
    @PreAuthorize("hasAnyRole('AMM', 'DOC', 'INF')")
    public ApiResponse<List<ArrivalModeDTO>> getAllArrivalModes(){
        return ApiResponse.success(arrivalModeService.getAllArrivalModes());
    }

    @Operation(
            summary = "Recupera una patologia dato il suo codice",
            description = "Recupero di una patologia dato il suo codice"
    )
    @GetMapping("/pathologies/{code}")
    @PreAuthorize("hasAnyRole('AMM', 'DOC', 'INF')")
    public ApiResponse<PathologyDTO> getPathologiesByCode(
            @Parameter(description = "Codice identificativo della patologia", example = "C02")
            @Valid
            @PathVariable
            String code
    ){
        PathologyDTO dto = pathologiesService.getPathologyById(code);

        return ApiResponse.success(dto);
    }

    @PostMapping("/pathologies")
    @PreAuthorize("hasRole('AMM')")
    public ApiResponse<PathologyDTO> createPathology(@Valid @RequestBody PathologyDTO dto){
        return ApiResponse.success(pathologiesService.createNewPathology(dto));
    }

    @DeleteMapping("/pathologies")
    @PreAuthorize("hasRole('AMM')")
    public ApiResponse<Void> deletePathology(@RequestParam String code){
        pathologiesService.deletePathology(code);

        return ApiResponse.success(null);
    }

    @PutMapping("/pathologies")
    @PreAuthorize("hasRole('AMM')")
    public ApiResponse<PathologyDTO> editPathology(@Valid @RequestBody PathologyDTO dto){
        PathologyDTO newDto = pathologiesService.editPathology(dto);
        return ApiResponse.success(newDto);
    }
}
