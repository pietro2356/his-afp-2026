package com.sio.backend.admissions;

import com.sio.backend.generics.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@CrossOrigin
@RequestMapping("/admissions")
class AdmissionController {
    private final AdmissionService service;

    public AdmissionController(AdmissionService service){
        this.service = service;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('AMM', 'DOC', 'INF')")
    public ApiResponse<List<AdmissionResponseDTO>> getActiveAdmissions(){
        return ApiResponse.success(service.getActiveAdmissions());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('AMM', 'DOC', 'INF')")
    public ApiResponse<AdmissionResponseDTO> getAdmissionById(@PathVariable Integer id){
        return ApiResponse.success(service.getAdmissionById(id));
    }

    @GetMapping("/braccialetto/{code}")
    @PreAuthorize("hasAnyRole('AMM', 'DOC', 'INF')")
    public ApiResponse<AdmissionResponseDTO> getAdmissionByBraccialetto(@PathVariable String code){
        return ApiResponse.success(service.getAdmissionByBraccialetto(code));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('DOC', 'INF')")
    public ApiResponse<AdmissionResponseDTO> accettaPaziente(
            @Valid @RequestBody AdmissionRequestDTO req
    ){
        return ApiResponse.success(service.accettazionePaziente(req));
    }

    // admissions/<ID>/stato
    @PutMapping("/{id}/stato")
    @PreAuthorize(
            "hasRole('DOC') or " +
                    "(hasRole('INF') and " +
                    "(#stato.name() == 'VIS' or #stato.name() == 'OBI'))"
    )
    public ApiResponse<AdmissionResponseDTO> updateStato(
            @PathVariable Integer id,
            @RequestParam AdmissionStatus stato
    ){
        return ApiResponse.success(service.updateStato(id, stato));
    }
}
